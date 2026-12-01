/**
 * Gabarits de plan (section 8.4) par position sur la carte et intensité. Une étape se
 * place par rapport à l'annonce (J0), au milieu de la campagne, à l'événement (J) ou à un
 * jalon de la fiche événement (pesée, conférence, journée média).
 */
import type { CampaignIntensity } from "@/types/v2";
import type { CardPosition, StepBlueprint } from "./blueprint-types";
import {
  ANNOUNCE,
  COUNTDOWN,
  FACEOFF,
  FIGHT_WEEK,
  FOCUS_1,
  FOCUS_2,
  INTRO_A,
  INTRO_B,
  LAST_SEATS,
  MEDIA,
  MOMENT,
  QUESTIONS,
  REACTION,
  RESULT_A,
  RESULT_B,
  SHARED_INTRO,
  STAKES,
  TICKETING,
  WALKOUT,
  WEIGH_IN,
} from "./steps";

export type { Anchor, BlueprintNames, CardPosition, StepBlueprint } from "./blueprint-types";

const MAIN = [
  ANNOUNCE,
  INTRO_A,
  INTRO_B,
  FOCUS_1,
  FOCUS_2,
  STAKES,
  COUNTDOWN(30),
  MEDIA,
  TICKETING,
  COUNTDOWN(10),
  FIGHT_WEEK,
  QUESTIONS,
  COUNTDOWN(3),
  FACEOFF,
  WEIGH_IN,
  LAST_SEATS,
  WALKOUT,
  RESULT_A,
  RESULT_B,
  REACTION,
  MOMENT,
];
/** Co-main : gabarit standard allégé (ni relais média, ni billetterie, ni dernier rappel, ni récap). */
const CO_MAIN_DROP = new Set(["media", "ticketing", "last_seats", "moment"]);
const REDUCED = [ANNOUNCE, SHARED_INTRO, FIGHT_WEEK, RESULT_A, RESULT_B];

export function blueprintFor(
  position: CardPosition,
  intensity: CampaignIntensity,
): StepBlueprint[] {
  if (position === "card" || position === "prelim") return REDUCED;
  const base = position === "co-main" ? MAIN.filter((s) => !CO_MAIN_DROP.has(s.key)) : MAIN;
  return base.filter((s) => {
    if (s.intenseOnly) return intensity === "intense";
    if (s.optional) return intensity !== "light";
    return true;
  });
}
