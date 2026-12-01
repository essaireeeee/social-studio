/**
 * Campagne (section 8.1) : sources (génération, wording, combat de la fight card),
 * combattants, storyline, plan. Logique pure.
 */
import { normalizeText } from "@/lib/editorial/text-utils";
import { eventLabelOf, findEvent } from "@/lib/generation/native/context";
import { fighterName } from "@/lib/studio/fighter-search";
import type { Fighter, Generation, HexEvent, Wording } from "@/types/domain";
import type {
  Campaign,
  CampaignIntensity,
  CampaignSourceType,
  CampaignStep,
  Storyline,
} from "@/types/v2";
import type { CardPosition } from "./blueprints";
import { planSteps, type PlannerInput } from "./planner";

export interface CampaignSource {
  type: CampaignSourceType;
  id: string;
  fighters: [Fighter, Fighter];
  event?: HexEvent;
  cardPosition: CardPosition;
  titleFight: boolean;
  /** Date de l'annonce (jour de la génération ou de la publication source). */
  announceDay?: string;
}

const byName = (name: unknown, fighters: readonly Fighter[]) =>
  typeof name === "string" && name.trim()
    ? fighters.find((f) => normalizeText(fighterName(f)) === normalizeText(name))
    : undefined;

const POSITIONS: Record<string, CardPosition> = {
  "main event": "main",
  "co-main event": "co-main",
  "combat classique": "card",
};

/** Combat annoncé par une génération (catégories d'annonce et de main event). */
export function sourceFromGeneration(
  generation: Generation,
  fighters: readonly Fighter[],
  events: readonly HexEvent[],
): CampaignSource | undefined {
  const { fields } = generation.brief;
  const a = byName(fields.fighterA, fighters);
  const b = byName(fields.fighterB, fighters);
  if (!a || !b) return undefined;
  const event = typeof fields.event === "string" ? findEvent(fields.event, events) : undefined;
  const position = POSITIONS[normalizeText(String(fields.cardPosition ?? ""))];
  const slot = event?.fightCard.find((f) => [f.fighterAId, f.fighterBId].includes(a.id));
  return {
    type: "generation",
    id: generation.id,
    fighters: [a, b],
    event,
    cardPosition: position ?? slot?.position ?? "main",
    titleFight: fields.title === true || Boolean(slot?.title),
    announceDay: generation.createdAt.slice(0, 10),
  };
}

/** Combat d'une fight card. */
export function sourceFromFight(
  event: HexEvent,
  index: number,
  fighters: readonly Fighter[],
): CampaignSource | undefined {
  const fight = event.fightCard[index];
  const a = fighters.find((f) => f.id === fight?.fighterAId);
  const b = fighters.find((f) => f.id === fight?.fighterBId);
  if (!fight || !a || !b) return undefined;
  return {
    type: "fight",
    id: `${event.id}:${index}`,
    fighters: [a, b],
    event,
    cardPosition: fight.position,
    titleFight: Boolean(fight.title),
  };
}

/** Annonce de combat de la bibliothèque : deux combattants liés, l'événement s'il est lié. */
export function sourceFromWording(
  wording: Wording,
  fighters: readonly Fighter[],
  events: readonly HexEvent[],
): CampaignSource | undefined {
  const [a, b] = wording.fighterIds.map((id) => fighters.find((f) => f.id === id));
  if (!a || !b) return undefined;
  const event = events.find((e) => e.id === wording.eventId);
  const slot = event?.fightCard.find((f) => [f.fighterAId, f.fighterBId].includes(a.id));
  return {
    type: "wording",
    id: wording.id,
    fighters: [a, b],
    event,
    cardPosition: slot?.position ?? "main",
    titleFight: Boolean(slot?.title),
    announceDay: wording.date?.slice(0, 10),
  };
}

export function campaignName(source: Pick<CampaignSource, "fighters" | "event">): string {
  const [a, b] = source.fighters;
  const versus = `${a.lastName} vs ${b.lastName}`;
  return source.event
    ? `${versus} : ${eventLabelOf(source.event.name, source.event.number)}`
    : versus;
}

export type PlanContext = Omit<
  PlannerInput,
  | "campaignId"
  | "fighters"
  | "event"
  | "cardPosition"
  | "titleFight"
  | "intensity"
  | "announceDay"
  | "angle"
>;

export function buildCampaign(
  source: CampaignSource,
  storyline: Storyline,
  intensity: CampaignIntensity,
  context: PlanContext & { id: string; now: Date },
): Campaign {
  const stamp = context.now.toISOString();
  const campaign: Campaign = {
    id: context.id,
    name: campaignName(source),
    status: "draft",
    sourceType: source.type,
    sourceId: source.id,
    eventId: source.event?.id,
    fighterIds: source.fighters.map((f) => f.id),
    cardPosition: source.cardPosition,
    titleFight: source.titleFight,
    intensity,
    storyline,
    steps: [],
    createdAt: stamp,
    updatedAt: stamp,
  };
  return { ...campaign, steps: replan(campaign, source, context) };
}

/**
 * Plan recalculé (intensité changée) : les étapes déjà planifiées dans le calendrier sont
 * gardées, les autres remplacées par le nouveau gabarit.
 */
export function replan(
  campaign: Campaign,
  source: Pick<CampaignSource, "fighters" | "event" | "announceDay">,
  context: PlanContext,
): CampaignStep[] {
  const kept = campaign.steps.filter((s) => s.status === "scheduled");
  const fresh = planSteps({
    ...context,
    campaignId: campaign.id,
    fighters: source.fighters,
    event: source.event,
    cardPosition: campaign.cardPosition,
    titleFight: campaign.titleFight,
    intensity: campaign.intensity,
    // J0 : date de la source, sinon aujourd'hui ; les étapes passées sont à rattraper.
    announceDay: source.announceDay ?? context.today,
    angle: campaign.storyline.angle,
  }).filter((s) => !kept.some((k) => k.categoryId === s.categoryId && k.title === s.title));
  return [...kept, ...fresh].map((s, order) => ({ ...s, order }));
}

export interface Progress {
  published: number;
  total: number;
}

/** « 4 / 14 étapes publiées » : étapes retenues, publiées dans le calendrier. */
export function progress(campaign: Campaign, publishedItemIds: ReadonlySet<string>): Progress {
  const active = campaign.steps.filter((s) => s.status !== "removed");
  return {
    total: active.length,
    published: active.filter((s) => s.calendarItemId && publishedItemIds.has(s.calendarItemId))
      .length,
  };
}
