/**
 * Contexte de campagne d'une génération (section 8.5) : le storyline validé, l'objectif de
 * l'étape et les textes déjà produits dans la campagne (anti-répétition à son échelle).
 * Logique pure.
 */
import type { Generation } from "@/types/domain";
import type { Campaign } from "@/types/v2";

export interface CampaignContext {
  name: string;
  angle: string;
  tagline?: string;
  keywords: string[];
  avoid: string[];
  stepTitle: string;
  stepObjective: string;
  stepAngle: string;
  /** Textes validés des autres étapes de la campagne. */
  validatedTexts: string[];
  /** Accroches de toutes les générations de la campagne : à ne pas répéter. */
  hooks: string[];
}

const firstLine = (text: string) =>
  text
    .split("\n")
    .find((line) => line.trim())
    ?.trim();

const textOf = (g: Generation) =>
  g.finalText ??
  (g.variants.find((v) => v.selected) ?? g.variants[0])?.revisions.at(-1)?.text ??
  "";

/** `undefined` si la campagne ou l'étape n'existe plus, ou si le storyline n'est pas validé. */
export function campaignContext(
  campaign: Campaign | undefined,
  stepId: string,
  generations: readonly Generation[],
): CampaignContext | undefined {
  const step = campaign?.steps.find((s) => s.id === stepId);
  if (!campaign || !step || !campaign.storyline.validated) return undefined;
  const own = generations.filter((g) => g.brief.campaign?.campaignId === campaign.id);
  const validated = own.filter((g) => g.status === "validated" || g.status === "published");
  return {
    name: campaign.name,
    angle: campaign.storyline.angle.trim(),
    tagline: campaign.storyline.tagline?.trim() || undefined,
    keywords: campaign.storyline.keywords.filter(Boolean),
    avoid: campaign.storyline.avoid.filter(Boolean),
    stepTitle: step.title,
    stepObjective: step.objective,
    stepAngle: step.angle || campaign.storyline.angle,
    validatedTexts: validated.map(textOf).filter(Boolean).slice(0, 10),
    hooks: own
      .flatMap((g) => g.variants.map((v) => firstLine(v.revisions.at(-1)?.text ?? "")))
      .filter((h): h is string => Boolean(h))
      .slice(0, 30),
  };
}
