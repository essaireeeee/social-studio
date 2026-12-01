/**
 * Brief partiel d'une étape (section 8.4) : catégorie, combattants, événement, lien vers la
 * campagne. Seulement des valeurs des fiches : le CM complète le reste dans le Studio.
 */
import { eventLabelOf } from "@/lib/generation/native/context";
import type { CampaignRef } from "@/types/domain";
import type { BriefDraft } from "@/types/v2";
import { PLATFORMS_BY_FORMAT, type CardPosition, type StepBlueprint } from "./blueprint-types";

const POSITION_LABELS: Record<CardPosition, string> = {
  main: "Main event",
  "co-main": "Co-main event",
  card: "Combat classique",
  prelim: "Combat classique",
};

export function stepBrief(
  bp: StepBlueprint,
  ctx: {
    campaignId: string;
    stepId: string;
    names: { A: string; B: string };
    event?: { id: string; name: string; number?: number; date?: string };
    cardPosition: CardPosition;
    titleFight: boolean;
    relativeDay: number;
  },
): BriefDraft {
  const { A, B } = ctx.names;
  const focus = bp.fighter === "B" ? B : A;
  const other = bp.fighter === "B" ? A : B;
  // Libellé de l'événement, comme le CM le saisit dans le Studio (résolu vers la fiche).
  const event = ctx.event ? eventLabelOf(ctx.event.name, ctx.event.number) : undefined;
  const fields: NonNullable<BriefDraft["fields"]> = {};
  const set = (key: string, value: string | boolean | undefined) => {
    if (value !== undefined && value !== "") fields[key] = value;
  };
  switch (bp.categoryId) {
    case "daily_fight_announce":
    case "daily_faceoff":
      set("fighterA", A);
      set("fighterB", B);
      set("event", event);
      if (bp.categoryId === "daily_fight_announce")
        set("cardPosition", POSITION_LABELS[ctx.cardPosition]);
      break;
    case "daily_main_event":
      set("fighterA", A);
      set("fighterB", B);
      set("event", event);
      set("cardPosition", POSITION_LABELS[ctx.cardPosition]);
      if (ctx.titleFight) set("title", true);
      break;
    case "daily_fighter_intro":
      set("fighter", focus);
      set("event", event);
      break;
    case "media_press":
      set("person", focus);
      break;
    case "daily_countdown":
      set("event", event);
      // Jours restants : seulement si la date de l'événement est connue.
      if (ctx.event?.date && ctx.relativeDay < 0) set("daysLeft", String(-ctx.relativeDay));
      break;
    case "daily_retro":
      set("subject", `${A} et ${B}`);
      set("event", event);
      break;
    case "live_walkout":
      set("fighter", focus);
      set("opponent", other);
      break;
    case "live_result":
      set("fighter1", A);
      set("fighter2", B);
      set("winner", focus);
      break;
    default:
      set("event", event);
  }
  const campaign: CampaignRef = { campaignId: ctx.campaignId, stepId: ctx.stepId };
  return {
    mode: bp.mode,
    categoryId: bp.categoryId,
    platform: PLATFORMS_BY_FORMAT[bp.format][0],
    fields,
    campaign,
  };
}
