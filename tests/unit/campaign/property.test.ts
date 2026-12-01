/**
 * Test de propriété (section 8, critères) : aucun fait, aucune date, aucun horaire hors
 * fiches n'apparaît dans les étapes d'un plan.
 */
import { describe, expect, it } from "vitest";
import { proposeAngles } from "@/lib/campaign/angles";
import { collectFacts } from "@/lib/campaign/facts";
import {
  DEFAULT_PREFERRED_TIMES,
  isMilestone,
  milestoneDay,
  planSteps,
  stepDay,
} from "@/lib/campaign/planner";
import { addDays } from "@/lib/calendar/time";
import type { CampaignIntensity } from "@/types/v2";
import type { MilestoneType } from "@/types/domain";
import { event, fighter, id, TODAY, TZ } from "./fixtures";

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}
const FIRST = ["Jean", "Paul", "Ali", "Karim", "Samba", "Tom", "Yanis", "Hugo"];
const LAST = ["Dupont", "Martin", "Fictif", "Essai", "Sima", "Exemple", "Démo"];
const POSITIONS = ["main", "co-main", "card", "prelim"] as const;
const INTENSITIES: CampaignIntensity[] = ["light", "standard", "intense"];
const MILESTONES: MilestoneType[] = ["weigh_in", "press_conference", "media_day", "open_workout"];

/** Nombres que les fiches autorisent : palmarès, séries, numéros, compte à rebours. */
const numbersIn = (text: string) => text.match(/\d+/g) ?? [];

describe("propriété : le plan ne contient que des informations des fiches", () => {
  it("300 combats aléatoires", () => {
    const random = rng(2026);
    const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]!;
    for (let run = 0; run < 300; run += 1) {
      const history = () =>
        Array.from({ length: Math.floor(random() * 5) }, (_, i) => ({
          date: addDays("2026-10-01", -90 * i),
          opponent: `${pick(FIRST)} ${pick(LAST)}`,
          result: pick(["W", "L", "D"] as const),
        }));
      const a = fighter(pick(FIRST), pick(LAST), {
        fightHistory: history(),
        record:
          random() < 0.5
            ? {
                wins: Math.floor(random() * 20),
                losses: Math.floor(random() * 5),
                draws: 0,
                asOf: "2026-10-01",
              }
            : undefined,
      });
      const b = fighter(pick(FIRST), `${pick(LAST)}-${run}`, { fightHistory: history() });
      const dated = random() < 0.8;
      const eventDay = addDays(TODAY, Math.floor(random() * 90) - 10);
      const ev = event({
        number: run + 1,
        date: dated ? eventDay : undefined,
        milestones: MILESTONES.filter(() => random() < 0.5).map((type) => ({
          type,
          date: random() < 0.8 ? addDays(eventDay, -Math.floor(random() * 4)) : undefined,
          confirmed: random() < 0.5,
        })),
      });
      const titleFight = random() < 0.3;
      const facts = collectFacts({
        fighters: [a, b],
        event: ev,
        cardPosition: "main",
        titleFight,
        today: TODAY,
      });
      const angle = proposeAngles([a, b], facts, { titleFight, city: ev.city })[0]!.angle;
      const steps = planSteps({
        campaignId: id(),
        fighters: [a, b],
        event: ev,
        cardPosition: pick(POSITIONS),
        titleFight,
        intensity: pick(INTENSITIES),
        announceDay: addDays(TODAY, -Math.floor(random() * 10)),
        today: TODAY,
        timeZone: TZ,
        prefs: { maxPostsPerDay: 1 + Math.floor(random() * 3), preferredTimes: {} },
        busy: [],
        angle,
        makeId: id,
      });

      const allowedNumbers = new Set([
        ...facts.flatMap((f) => numbersIn(f.value)),
        ...numbersIn(`${a.lastName} ${b.lastName}`),
        "30",
        "10",
        "3",
        "1",
        "2", // compte à rebours J-30, J-10, J-3 ; focus 1/2, 2/2
      ]);
      for (const step of steps) {
        const day = stepDay(step, ev, TZ);
        // Dates : seulement depuis la fiche (événement, jalons confirmés) et l'annonce.
        if (!dated) expect(day, step.title).toBeUndefined();
        // Jalon : sa date confirmée, et seulement si l'événement est daté (sinon plan relatif).
        if (dated && isMilestone(step.dependsOn)) {
          expect(day).toBe(milestoneDay(ev, step.dependsOn, TZ));
        }
        if (step.status !== "removed" && day)
          expect(day >= TODAY, `${run} ${step.title}`).toBe(true);
        // Heure : un paramètre, jamais un horaire d'événement.
        expect(DEFAULT_PREFERRED_TIMES).toContain(step.suggestedTime);
        const texts = [
          step.title,
          step.objective,
          step.angle,
          ...Object.values(step.briefDraft.fields ?? {}).map(String),
        ];
        for (const text of texts) {
          expect(text, text).not.toMatch(/\b\d{1,2}\s?h(\s?\d{2})?\b|\b\d{1,2}:\d{2}\b/);
          // Une date dans un texte vient d'un fait (historique de combats, palmarès daté).
          for (const date of text.match(/\b\d{2}\/\d{2}\/\d{4}\b/g) ?? []) {
            expect(
              facts.some((f) => f.value.includes(date)),
              `${run} « ${text} »`,
            ).toBe(true);
          }
          for (const number of numbersIn(text)) {
            if (step.briefDraft.fields?.daysLeft === number) continue;
            if (ev.id.includes(number) || a.id.includes(number)) continue;
            expect(allowedNumbers.has(number), `${run} « ${text} » : ${number}`).toBe(true);
          }
        }
      }
    }
  });
});
