import { describe, expect, it } from "vitest";
import {
  attachGeneration,
  duplicateItem,
  eventItems,
  itemTone,
  markMissed,
  newItem,
  planFromGeneration,
  titleFor,
} from "@/lib/calendar/items";
import { toUtcIso } from "@/lib/calendar/time";
import {
  agendaGroups,
  EMPTY_FILTERS,
  entriesBetween,
  layoutDay,
  matchesFilters,
  overloadedDays,
  toPlan,
} from "@/lib/calendar/views";
import { CalendarItemSchema } from "@/types/v2";
import type { Generation, HexEvent } from "@/types/domain";
import { id, item, NOW, TZ } from "./fixtures";

const generation = (status: Generation["status"] = "validated"): Generation => ({
  id: id(),
  createdAt: NOW.toISOString(),
  updatedAt: NOW.toISOString(),
  brief: {
    mode: "live",
    categoryId: "live_ko",
    platform: "instagram",
    fields: { winner: "Karim Fictif", fighter2: "Tom Essai" },
    hashtagIds: [],
  },
  engine: "native",
  referenceIds: [],
  variants: [],
  status,
});

describe("éléments", () => {
  it("planifier un wording : texte copié, génération liée, statut selon la validation", () => {
    const g = generation();
    expect(titleFor(g)).toBe("KO / TKO : Karim Fictif");
    const planned = planFromGeneration(
      g,
      {
        schedule: { day: "2026-12-04", time: "18:00" },
        platforms: ["instagram"],
        text: "Texte validé.",
      },
      NOW,
      TZ,
      id(),
    );
    expect(CalendarItemSchema.parse(planned)).toBeTruthy();
    expect(planned).toMatchObject({
      type: "post",
      status: "ready",
      scheduledAt: "2026-12-04T17:00:00.000Z",
      generationId: g.id,
      finalText: "Texte validé.",
      mode: "live",
      categoryId: "live_ko",
    });
    expect(planned.briefDraft?.fields?.winner).toBe("Karim Fictif");
    const draft = planFromGeneration(
      generation("draft"),
      { schedule: { day: "2026-12-04" }, platforms: [], text: "x" },
      NOW,
      TZ,
      id(),
    );
    expect(draft).toMatchObject({ status: "draft", allDay: true, scheduledAt: "2026-12-04" });
    const linked = attachGeneration(item({ status: "idea" }), g, "Nouveau texte", NOW);
    expect(linked).toMatchObject({
      status: "ready",
      generationId: g.id,
      finalText: "Nouveau texte",
    });
  });

  it("« À confirmer » n'a jamais de date", () => {
    const pending = newItem(
      {
        type: "post",
        title: "Pesée",
        status: "to_confirm",
        schedule: { day: "2026-12-11", time: "12:00" },
      },
      NOW,
      TZ,
      id(),
    );
    expect(pending.scheduledAt).toBeUndefined();
    expect(CalendarItemSchema.safeParse(pending).success).toBe(true);
  });

  it("posts passés sans publication : « Non publié » au chargement", () => {
    const past = item({ scheduledAt: "2026-12-02T17:00:00.000Z" });
    const published = item({ scheduledAt: "2026-12-02T17:00:00.000Z", status: "published" });
    const future = item();
    const reminder = item({ type: "reminder", scheduledAt: "2026-12-01T08:00:00.000Z" });
    const series = item({ scheduledAt: "2026-11-02T17:00:00.000Z", rrule: "FREQ=WEEKLY" });
    const today = item({ scheduledAt: "2026-12-03", allDay: true });
    const missed = markMissed([past, published, future, reminder, series, today], NOW, TZ);
    expect(missed.map((m) => m.id)).toEqual([past.id]);
    expect(missed[0]!.status).toBe("missed");
  });

  it("dupliquer, couleurs, événements des fiches en lecture seule", () => {
    const copy = duplicateItem(
      item({ status: "published", publishedAt: NOW.toISOString() }),
      NOW,
      id(),
    );
    expect(copy).toMatchObject({ status: "draft", title: "Présentation de Karim Fictif (copie)" });
    expect(copy.publishedAt).toBeUndefined();
    expect(itemTone(item({ mode: "live" }))).toBe("live");
    expect(itemTone(item({ mode: "daily" }))).toBe("daily");
    expect(itemTone(item({ type: "reminder" }))).toBe("reminder");
    const event = {
      id: id(),
      name: "HEXAGONE MMA",
      number: 12,
      date: "2026-12-12",
      broadcasters: [],
      fightCard: [],
      milestones: [],
      links: [],
      confirmedSchedule: false,
      updatedAt: NOW.toISOString(),
    } satisfies HexEvent;
    const [entry] = eventItems([event, { ...event, id: id(), date: undefined }]);
    expect(entry).toMatchObject({
      type: "event",
      title: "HEXAGONE MMA 12",
      allDay: true,
      scheduledAt: "2026-12-12",
    });
  });
});

describe("vues", () => {
  const items = [
    item({ title: "B", scheduledAt: toUtcIso("2026-12-04", "18:00", TZ) }),
    item({
      title: "A",
      scheduledAt: toUtcIso("2026-12-04", "09:00", TZ),
      mode: "live",
      platforms: ["x"],
    }),
    item({
      title: "Récap",
      scheduledAt: toUtcIso("2026-11-30", "08:00", TZ),
      rrule: "FREQ=WEEKLY;BYDAY=MO",
    }),
    item({ title: "Gala", type: "event", scheduledAt: "2026-12-12", allDay: true }),
    item({ title: "Idée", status: "idea", scheduledAt: undefined }),
  ];

  it("développe les séries et trie par jour puis heure", () => {
    const entries = entriesBetween(items, "2026-11-30", "2026-12-13", TZ);
    expect(entries.map((e) => `${e.day} ${e.time ?? "journée"} ${e.item.title}`)).toEqual([
      "2026-11-30 08:00 Récap",
      "2026-12-04 09:00 A",
      "2026-12-04 18:00 B",
      "2026-12-07 08:00 Récap",
      "2026-12-12 journée Gala",
    ]);
    expect(new Set(entries.map((e) => e.key)).size).toBe(entries.length);
    expect(toPlan(items).map((i) => i.title)).toEqual(["Idée"]);
    const groups = agendaGroups(entries, "2026-12-04");
    expect(groups.map((g) => g.label)).toEqual([
      "Lundi 30 novembre",
      "Aujourd'hui",
      "Lundi 7 décembre",
      "Samedi 12 décembre",
    ]);
  });

  it("filtres : plateforme, mode, statut ; les événements restent visibles", () => {
    const only = (patch: Partial<typeof EMPTY_FILTERS>) =>
      items.filter((i) => matchesFilters(i, { ...EMPTY_FILTERS, ...patch })).map((i) => i.title);
    expect(only({ platforms: ["x"] })).toEqual(["A", "Gala"]);
    expect(only({ modes: ["live"] })).toEqual(["A", "Gala"]);
    expect(only({ statuses: ["idea"] })).toEqual(["Gala", "Idée"]);
  });

  it("surcharge : plus de N posts le même jour sur la même plateforme", () => {
    const day = Array.from({ length: 4 }, (_, i) =>
      item({ scheduledAt: toUtcIso("2026-12-05", `1${i}:00`, TZ) }),
    );
    const entries = entriesBetween(day, "2026-12-05", "2026-12-05", TZ);
    expect(overloadedDays(entries, 3).get("2026-12-05")).toEqual(["instagram"]);
    expect(overloadedDays(entries, 4).size).toBe(0);
  });

  it("blocs horaires : position, chevauchements côte à côte", () => {
    const day = [
      item({ scheduledAt: toUtcIso("2026-12-05", "09:00", TZ) }),
      item({ scheduledAt: toUtcIso("2026-12-05", "09:15", TZ) }),
      item({ scheduledAt: toUtcIso("2026-12-05", "12:00", TZ) }),
      item({ scheduledAt: toUtcIso("2026-12-05", "05:00", TZ) }),
    ];
    const blocks = layoutDay(entriesBetween(day, "2026-12-05", "2026-12-05", TZ), 7, 24, TZ);
    expect(blocks.map((b) => [b.top, b.lane, b.lanes])).toEqual([
      [0, 0, 1], // 5 h, avant la plage : collé en haut
      [120, 0, 2],
      [135, 1, 2],
      [300, 0, 1],
    ]);
  });
});
