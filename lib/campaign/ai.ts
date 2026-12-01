/**
 * Enrichissement IA d'un plan (section 8.7) : contrat de `/api/campaign/plan` et application
 * pure du résultat. L'IA reformule les angles et objectifs, propose au plus 3 étapes, sans
 * créer de date, de jalon ni de fait : toute proposition qui en contient est écartée.
 */
import { z } from "zod";
import { getCategory } from "@/lib/categories/registry";
import type { Campaign, CampaignStep } from "@/types/v2";

const text = (max: number) => z.string().trim().max(max);

export const CampaignPlanRequestSchema = z.object({
  provider: z.enum(["anthropic", "openai"]),
  facts: z.array(text(500)).max(100),
  storyline: z.object({
    angle: text(500),
    tagline: text(200).optional(),
    keywords: z
      .array(text(60))
      .max(20)
      .default(() => []),
    avoid: z
      .array(text(100))
      .max(20)
      .default(() => []),
  }),
  steps: z
    .array(
      z.object({
        id: text(100).min(1),
        phase: text(40),
        title: text(200),
        objective: text(500),
        angle: text(500),
        categoryId: text(60),
      }),
    )
    .min(1)
    .max(30),
});
export type CampaignPlanRequest = z.infer<typeof CampaignPlanRequestSchema>;

export const AiPlanSchema = z.object({
  steps: z
    .array(
      z.object({ id: text(100), objective: text(300).optional(), angle: text(300).optional() }),
    )
    .max(30)
    .default(() => []),
  additions: z
    .array(
      z.object({
        afterStepId: text(100),
        title: text(120).min(1),
        objective: text(300).min(1),
        angle: text(300),
        categoryId: text(60),
        reason: text(300).min(1),
      }),
    )
    .max(3)
    .default(() => []),
});
export type AiPlan = z.infer<typeof AiPlanSchema>;

export interface CampaignPlanResponse {
  status: "ok" | "disabled" | "unavailable";
  plan?: AiPlan;
  message?: string;
}

const TIME = /\b\d{1,2}\s?h(\s?\d{2})?\b|\b\d{1,2}:\d{2}\b/i;
const DATE =
  /\b\d{1,2}\/\d{1,2}(\/\d{2,4})?\b|\b\d{1,2}(er)?\s+(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\b/i;

/** Texte acceptable : ni date, ni horaire, ni nombre absent des faits et du plan natif. */
export function withinFacts(value: string, allowed: string): boolean {
  if (TIME.test(value) || DATE.test(value)) return false;
  return (value.match(/\d+/g) ?? []).every((n) => allowed.includes(n));
}

export function planRequest(
  campaign: Campaign,
  facts: readonly string[],
  provider: "anthropic" | "openai",
): CampaignPlanRequest {
  return {
    provider,
    facts: [...facts],
    storyline: {
      angle: campaign.storyline.angle,
      tagline: campaign.storyline.tagline,
      keywords: campaign.storyline.keywords,
      avoid: campaign.storyline.avoid,
    },
    steps: campaign.steps
      .filter((s) => s.status !== "removed")
      .map((s) => ({
        id: s.id,
        phase: s.phase,
        title: s.title,
        objective: s.objective,
        angle: s.angle,
        categoryId: s.categoryId,
      })),
  };
}

/** Applique la réponse : reformulations sûres, ajouts « Proposé par l'IA » en statut proposé. */
export function applyAiPlan(
  campaign: Campaign,
  plan: AiPlan,
  facts: readonly string[],
  makeId: () => string,
): { steps: CampaignStep[]; rejected: number } {
  const allowed = [
    ...facts,
    campaign.storyline.angle,
    campaign.storyline.tagline ?? "",
    ...campaign.steps.map((s) => s.title),
  ].join(" ");
  let rejected = 0;
  const ok = (value?: string) => {
    if (value === undefined) return false;
    if (withinFacts(value, allowed)) return true;
    rejected += 1;
    return false;
  };
  const steps = campaign.steps.map((step) => {
    const change = plan.steps.find((c) => c.id === step.id);
    if (!change) return step;
    return {
      ...step,
      ...(ok(change.objective) ? { objective: change.objective! } : {}),
      ...(ok(change.angle) ? { angle: change.angle! } : {}),
    };
  });
  for (const addition of plan.additions) {
    const anchor = steps.find((s) => s.id === addition.afterStepId);
    const category = getCategory(addition.categoryId);
    const texts = [addition.title, addition.objective, addition.angle, addition.reason];
    if (!anchor || !category || !texts.every((v) => withinFacts(v, allowed))) {
      rejected += 1;
      continue;
    }
    const id = makeId();
    // Même place que l'étape d'ancrage : aucune date nouvelle.
    steps.splice(steps.indexOf(anchor) + 1, 0, {
      ...anchor,
      id,
      title: addition.title,
      objective: addition.objective,
      angle: addition.angle,
      mode: category.mode,
      categoryId: category.id,
      briefDraft: {
        ...anchor.briefDraft,
        mode: category.mode,
        categoryId: category.id,
        campaign: { campaignId: campaign.id, stepId: id },
      },
      status: "proposed",
      proposedBy: "ai",
      reason: addition.reason,
      calendarItemId: undefined,
      note: undefined,
    });
  }
  return { steps: steps.map((s, order) => ({ ...s, order })), rejected };
}
