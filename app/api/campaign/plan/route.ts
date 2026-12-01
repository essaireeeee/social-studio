import { readJsonBody, reply } from "@/lib/ai/http";
import { CampaignPlanRequestSchema } from "@/lib/campaign/ai";
import { enrichPlan } from "@/lib/campaign/ai.server";

/**
 * Enrichissement IA d'un plan de campagne (section 8.7). Le plan natif est calculé côté
 * client ; l'IA ne fait que reformuler et proposer. Jamais bloquant : une IA absente ou en
 * échec renvoie un statut, le plan natif reste.
 */
export async function POST(request: Request): Promise<Response> {
  const parsed = CampaignPlanRequestSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return reply({ error: "invalid_request", message: "Plan invalide." }, 400);
  return reply(await enrichPlan(parsed.data, request.headers, request.signal));
}
