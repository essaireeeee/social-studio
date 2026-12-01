/** Appel du fournisseur IA pour enrichir un plan de campagne (section 8.7). Code serveur. */
import { extractJson } from "@/lib/ai/adapter";
import { redact, resolveKeyContext, safeLog } from "@/lib/ai/keys";
import { getAdapter, getDriver } from "@/lib/ai/registry";
import { AiPlanSchema, type CampaignPlanRequest, type CampaignPlanResponse } from "./ai";

export const CAMPAIGN_PLAN_SYSTEM = [
  "Tu aides le community manager d'une ligue française de MMA à préparer la campagne d'un combat.",
  "Tu peux reformuler l'objectif et l'angle de chaque étape pour qu'ils servent mieux le storyline, et proposer au plus 3 étapes supplémentaires, chacune avec sa justification.",
  "Interdits : aucune date, aucun horaire, aucun jalon (pesée, conférence…) qui ne figure pas déjà dans le plan, aucun fait (palmarès, résultat, chiffre, citation) absent de <faits>.",
  "Une étape ajoutée se place après une étape existante (`afterStepId`) et utilise une catégorie existante du plan.",
  'Réponds en JSON : {"steps":[{"id":"…","objective":"…","angle":"…"}],"additions":[{"afterStepId":"…","title":"…","objective":"…","angle":"…","categoryId":"…","reason":"…"}]}.',
].join("\n");

const inTag = (s: string) => s.replace(/[<>]/g, "");

export async function enrichPlan(
  request: CampaignPlanRequest,
  headers: Headers,
  signal?: AbortSignal,
): Promise<CampaignPlanResponse> {
  const { provider } = request;
  const adapter = getAdapter(provider);
  const ctx = resolveKeyContext(provider, headers, {
    defaultModel: getDriver(provider).defaultModel,
  });
  if (!adapter.isConfigured(ctx))
    return { status: "disabled", message: `${adapter.label} n'est pas configuré.` };
  const timeout = AbortSignal.timeout(ctx.timeoutMs);
  const user = [
    `<faits>${inTag(JSON.stringify(request.facts))}</faits>`,
    `<storyline>${inTag(JSON.stringify(request.storyline))}</storyline>`,
    `<plan>${inTag(JSON.stringify(request.steps))}</plan>`,
  ].join("\n");
  try {
    const raw = await getDriver(provider).complete(
      {
        system: CAMPAIGN_PLAN_SYSTEM,
        user,
        formatName: "campaign_plan",
        schema: AiPlanSchema,
        maxTokens: 3_000,
        effort: "low",
      },
      ctx,
      signal ? AbortSignal.any([signal, timeout]) : timeout,
    );
    const parsed = AiPlanSchema.safeParse(JSON.parse(extractJson(raw)));
    if (!parsed.success)
      return { status: "unavailable", message: "Réponse de l'IA illisible : plan natif conservé." };
    return { status: "ok", plan: parsed.data };
  } catch (error) {
    safeLog("warn", "campaign.ai.unavailable", {
      provider,
      reason: redact(error instanceof Error ? error.name : "inconnu", [ctx.apiKey]),
    });
    return {
      status: "unavailable",
      message: "Enrichissement IA indisponible : plan natif conservé.",
    };
  }
}
