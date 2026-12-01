import { describe, expect, it } from "vitest";
import { snoozeDay } from "@/lib/suggestions/actions";
import {
  dismissPenalty,
  generateCandidates,
  mergeSuggestions,
  pickDaily,
  priorityOf,
  scoreOf,
  segmentLists,
} from "@/lib/suggestions/engine";
import type { Candidate } from "@/lib/suggestions/types";
import type { Suggestion, SuggestionKind } from "@/types/v2";
import { at, day, event, fighter, input, NOW, wording } from "./fixtures";

let k = 0;
function candidate(patch: Partial<Candidate> = {}): Candidate {
  k += 1;
  return {
    kind: "fighter_spotlight",
    dedupeKey: `key-${k}`,
    title: "Présenter Jean Dupont avant HEXAGONE MMA 14",
    why: "Combat dans 12 jours.",
    sources: [{ type: "fighter", id: "fighter-1", label: "Jean Dupont" }],
    mode: "daily",
    categoryId: "daily_fighter_intro",
    platforms: ["instagram"],
    suggestedDate: day(0),
    briefDraft: {},
    signals: { urgency: 30, gap: 20, importance: 10, balance: 0, freshness: 5 },
    ...patch,
  };
}

let i = 0;
const newId = () => `s-${(i += 1)}`;
const DAY = 86_400_000;
const later = (days: number) => new Date(NOW.getTime() + days * DAY);

function merged(candidates: Candidate[], stored: Suggestion[] = [], now = NOW) {
  return mergeSuggestions(candidates, stored, now, newId);
}

describe("score et priorité (section 9.5)", () => {
  it("somme des composantes, bornée à 100", () => {
    expect(scoreOf(candidate(), [], NOW)).toBe(65);
    expect(priorityOf(65)).toBe("high");
    expect(priorityOf(40)).toBe("medium");
    expect(priorityOf(10)).toBe("low");
  });

  it("idée proche refusée il y a moins de 14 jours : pénalité selon le motif", () => {
    const c = candidate();
    const dismissed = (reason: string | undefined, daysAgo: number): Suggestion => ({
      ...merged([candidate({ dedupeKey: "other" })]).put[0]!,
      status: "dismissed",
      dismissedAt: new Date(NOW.getTime() - daysAgo * DAY).toISOString(),
      ...(reason ? { dismissReason: reason } : {}),
    });
    expect(dismissPenalty(c, [dismissed("not_relevant", 3)], NOW)).toBe(20);
    expect(dismissPenalty(c, [dismissed("bad_timing", 3)], NOW)).toBe(5);
    expect(dismissPenalty(c, [dismissed(undefined, 3)], NOW)).toBe(10);
    expect(dismissPenalty(c, [dismissed("not_relevant", 20)], NOW)).toBe(0);
    // Autre type : pas une idée proche.
    expect(dismissPenalty(candidate({ kind: "upcoming_event" }), [dismissed("done", 1)], NOW)).toBe(
      0,
    );
  });
});

describe("fusion avec les suggestions enregistrées", () => {
  it("une suggestion ignorée ne revient pas le lendemain", () => {
    const c = candidate();
    const [first] = merged([c]).put;
    const dismissed: Suggestion = {
      ...first!,
      status: "dismissed",
      dismissedAt: NOW.toISOString(),
      dismissReason: "not_relevant",
    };
    const tomorrow = merged([c], [dismissed], later(1));
    expect(tomorrow.put).toHaveLength(0);
    expect(tomorrow.remove).toHaveLength(0);
  });

  it("« Mauvais moment » : l'idée revient après 7 jours", () => {
    const c = candidate();
    const [first] = merged([c]).put;
    const dismissed: Suggestion = {
      ...first!,
      status: "dismissed",
      dismissedAt: NOW.toISOString(),
      dismissReason: "bad_timing",
    };
    expect(merged([c], [dismissed], later(3)).put).toHaveLength(0);
    const back = merged([c], [dismissed], later(8)).put;
    expect(back).toHaveLength(1);
    expect(back[0]).toMatchObject({ id: first!.id, status: "new" });
  });

  it("acceptée : jamais reproposée ; reportée : reste reportée jusqu'à la date", () => {
    const c = candidate();
    const [first] = merged([c]).put;
    expect(merged([c], [{ ...first!, status: "accepted" }], later(1)).put).toHaveLength(0);
    const snoozed: Suggestion = {
      ...first!,
      status: "snoozed",
      snoozedUntil: later(3).toISOString(),
    };
    expect(merged([c], [snoozed], later(1)).put[0]!.status).toBe("snoozed");
    expect(merged([c], [snoozed], later(4)).put[0]!.status).toBe("new");
  });

  it("texte mis à jour, identité, statut vu et reformulation gardés ; idée périmée retirée", () => {
    const c = candidate();
    const [first] = merged([c]).put;
    const seen: Suggestion = {
      ...first!,
      status: "seen",
      refined: { title: "Titre reformulé", angle: "Angle" },
    };
    const stale = merged([candidate({ dedupeKey: "stale" })]).put[0]!;
    const next = merged([{ ...c, why: "Combat dans 11 jours." }], [seen, stale], later(1));
    expect(next.put[0]).toMatchObject({
      id: first!.id,
      status: "seen",
      why: "Combat dans 11 jours.",
      refined: { title: "Titre reformulé", angle: "Angle" },
      createdAt: first!.createdAt,
    });
    expect(next.remove).toEqual([stale.id]);
  });
});

describe("liste du jour et segments", () => {
  const make = (kind: SuggestionKind, score: number, date = day(0)) =>
    ({
      ...merged([candidate({ kind, suggestedDate: date })]).put[0]!,
      score,
    }) as Suggestion;

  it("8 suggestions au plus, au moins 2 types différents", () => {
    const same = Array.from({ length: 10 }, (_, n) => make("fighter_spotlight", 90 - n));
    const other = make("calendar_gap", 20);
    const daily = pickDaily([...same, other]);
    expect(daily).toHaveLength(8);
    expect(new Set(daily.map((s) => s.kind)).size).toBe(2);
    expect(daily.at(-1)!.kind).toBe("calendar_gap");
  });

  it("Aujourd'hui, Cette semaine, Plus tard (reportées comprises)", () => {
    const today = make("upcoming_event", 50);
    const week = make("calendar_gap", 40, day(3));
    const far = make("ticketing_push", 30, day(12));
    const snoozed = { ...make("anniversary", 60), status: "snoozed" as const };
    const dismissed = { ...make("format_balance", 70), status: "dismissed" as const };
    const lists = segmentLists([today, week, far, snoozed, dismissed], day(0));
    expect(lists.today.map((s) => s.id)).toEqual([today.id]);
    expect(lists.week.map((s) => s.id)).toEqual([week.id]);
    expect(lists.later.map((s) => s.id).sort()).toEqual([far.id, snoozed.id].sort());
  });
});

describe("Plus tard", () => {
  it("demain, dans 3 jours, lundi prochain", () => {
    // Mardi 1er décembre 2026.
    expect(snoozeDay("tomorrow", day(0))).toBe(day(1));
    expect(snoozeDay("three_days", day(0))).toBe(day(3));
    expect(snoozeDay("next_week", day(0))).toBe(day(6));
  });
});

describe("dédoublonnage des candidats", () => {
  it("une idée par dedupeKey ; un combattant présent sur deux cartes garde une idée par événement", () => {
    const dupont = fighter("Jean", "Dupont");
    const martin = fighter("Paul", "Martin");
    const ev = event({
      date: day(12),
      fightCard: [{ fighterAId: dupont.id, fighterBId: martin.id, position: "main" }],
    });
    const data = input({
      fighters: [dupont, martin],
      events: [ev],
      wordings: [wording({ date: at(-3), fighterIds: [martin.id] })],
    });
    const candidates = generateCandidates(data);
    const keys = candidates.map((c) => c.dedupeKey);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toContain(`fighter_spotlight:${dupont.id}:${ev.id}`);
    // Deux passages du moteur sur les mêmes données : mêmes clés, aucune idée en double.
    expect(
      generateCandidates(data)
        .map((c) => c.dedupeKey)
        .sort(),
    ).toEqual([...keys].sort());
  });
});
