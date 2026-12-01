import { describe, expect, it } from "vitest";
import { blueprintFor } from "@/lib/campaign/blueprints";
import { planSteps, relativeLabel, stepDay, type PlannerInput } from "@/lib/campaign/planner";
import type { HexEvent } from "@/types/domain";
import { event, fighter, id, PREFS, TODAY, TZ } from "./fixtures";

const A = fighter("Jean", "Dupont");
const B = fighter("Paul", "Martin");

function plan(ev: HexEvent | undefined, patch: Partial<PlannerInput> = {}) {
  const input: PlannerInput = {
    campaignId: id(),
    fighters: [A, B],
    event: ev,
    cardPosition: "main",
    titleFight: false,
    intensity: "standard",
    announceDay: TODAY,
    today: TODAY,
    timeZone: TZ,
    prefs: PREFS,
    busy: [],
    angle: "Une ceinture, deux trajectoires.",
    makeId: id,
    ...patch,
  };
  const steps = planSteps(input);
  const active = steps.filter((s) => s.status !== "removed");
  return {
    steps,
    active,
    day: (key: string) =>
      stepDay(
        active.find((s) => s.title.startsWith(key))!,
        ev,
        TZ,
      ),
  };
}

describe("plan daté (section 8.4)", () => {
  it("main event daté, pesée confirmée : 12 à 15 étapes, pesée à sa date, rien avant aujourd'hui", () => {
    const ev = event({ milestones: [{ type: "weigh_in", date: "2027-01-22", confirmed: true }] });
    const { active, day } = plan(ev);
    expect(active.length).toBeGreaterThanOrEqual(12);
    expect(active.length).toBeLessThanOrEqual(15);
    expect(day("Pesée")).toBe("2027-01-22");
    expect(day("Annonce officielle")).toBe(TODAY);
    expect(day("Présentation de Jean Dupont")).toBe("2026-12-03");
    expect(day("Présentation de Paul Martin")).toBe("2026-12-05");
    expect(day("Lancement de la Fight Week")).toBe("2027-01-16");
    expect(day("Résultat : victoire de Jean Dupont")).toBe("2027-01-23");
    expect(day("Réaction du vainqueur")).toBe("2027-01-24");
    const dated = active.map((s) => stepDay(s, ev, TZ)).filter(Boolean) as string[];
    expect(dated.every((d) => d >= TODAY)).toBe(true);
    // Jalons non confirmés (conférence, journée média) : pas de date.
    expect(day("Conférence et face-à-face")).toBeUndefined();
    expect(day("Relais média")).toBeUndefined();
  });

  it("même combat sans pesée confirmée : étape pesée sans date", () => {
    const ev = event({ milestones: [{ type: "weigh_in", date: "2027-01-22", confirmed: false }] });
    expect(plan(ev).day("Pesée")).toBeUndefined();
    expect(plan(event()).day("Pesée")).toBeUndefined();
  });

  it("événement sans date : plan relatif, aucune date absolue", () => {
    const ev = event({ date: undefined });
    const { active } = plan(ev);
    expect(active.every((s) => stepDay(s, ev, TZ) === undefined)).toBe(true);
    expect(active.map((s) => relativeLabel(s.relativeDay)).slice(0, 3)).toEqual([
      "J-42",
      "J-40",
      "J-38",
    ]);
    expect(active.find((s) => s.categoryId === "daily_countdown")).toBeUndefined();
  });

  it("annonce passée : étapes « à rattraper » ou retirées, jamais avant aujourd'hui", () => {
    const ev = event({ date: "2026-12-20" });
    const { steps, active } = plan(ev, { announceDay: "2026-11-25" });
    const intro = steps.find((s) => s.title === "Présentation de Jean Dupont")!;
    expect(stepDay(intro, ev, TZ)).toBe(TODAY);
    expect(intro.note).toMatch(/^À rattraper : prévu le 27\/11\/2026/);
    const dated = active.map((s) => stepDay(s, ev, TZ)).filter(Boolean) as string[];
    expect(dated.every((d) => d >= TODAY)).toBe(true);
    const past = plan(event({ date: "2026-11-28" })).steps;
    expect(
      past
        .filter((s) => s.status !== "removed")
        .every((s) => (stepDay(s, event({ date: "2026-11-28" }), TZ) ?? TODAY) >= TODAY),
    ).toBe(true);
  });

  it("jour chargé : décalage d'un jour, deux présentations jamais le même jour", () => {
    const ev = event();
    const busy = [
      { day: "2026-12-03", platforms: ["instagram" as const], categoryId: "daily_fighter_intro" },
    ];
    const { day, active } = plan(ev, { busy });
    expect(day("Présentation de Jean Dupont")).toBe("2026-12-04");
    expect(active.find((s) => s.title === "Présentation de Jean Dupont")!.note).toMatch(/Décalé/);
  });

  it("heures préférées par plateforme, jamais un horaire d'événement", () => {
    const { active } = plan(event({ broadcasters: [{ name: "RMC SPORT", startTime: "20:45" }] }));
    expect(new Set(active.map((s) => s.suggestedTime))).toEqual(new Set(["12:30", "18:30"]));
    const custom = plan(event(), {
      prefs: { maxPostsPerDay: 3, preferredTimes: { instagram: ["19:00"] } },
    });
    expect(new Set(custom.active.map((s) => s.suggestedTime))).toEqual(new Set(["19:00"]));
  });

  it("intensité et position : léger, fort, co-main, combat classique", () => {
    expect(blueprintFor("main", "light").length).toBe(7);
    expect(blueprintFor("main", "standard").length).toBe(15);
    expect(blueprintFor("main", "intense").length).toBe(21);
    expect(blueprintFor("co-main", "standard").length).toBe(11);
    expect(blueprintFor("card", "intense").map((s) => s.key)).toEqual([
      "announce",
      "intro_both",
      "fight_week",
      "result_a",
      "result_b",
    ]);
  });

  it("brief de chaque étape : combattants, événement, lien vers la campagne", () => {
    const ev = event();
    const campaignId = id();
    const { active } = plan(ev, { campaignId, intensity: "intense" });
    const result = active.find((s) => s.title === "Résultat : victoire de Paul Martin")!;
    expect(result.briefDraft).toMatchObject({
      mode: "live",
      categoryId: "live_result",
      fields: { fighter1: "Jean Dupont", fighter2: "Paul Martin", winner: "Paul Martin" },
      campaign: { campaignId, stepId: result.id },
    });
    const countdown = active.find((s) => s.title === "Compte à rebours : J-10")!;
    expect(countdown.briefDraft.fields).toMatchObject({ event: "HEXAGONE MMA 14", daysLeft: "10" });
  });
});
