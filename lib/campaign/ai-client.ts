/** Appel du navigateur vers `/api/campaign/plan` (enrichissement IA, jamais bloquant). */
import { headersFor } from "@/lib/generation/ai-client";
import type { Campaign } from "@/types/v2";
import { planRequest, type CampaignPlanResponse } from "./ai";

export async function requestAiPlan(
  campaign: Campaign,
  facts: readonly string[],
  provider: "anthropic" | "openai",
): Promise<CampaignPlanResponse> {
  try {
    const response = await fetch("/api/campaign/plan", {
      method: "POST",
      headers: headersFor(provider),
      body: JSON.stringify(planRequest(campaign, facts, provider)),
      cache: "no-store",
    });
    if (!response.ok) return { status: "unavailable", message: "Plan non transmis à l'IA." };
    return (await response.json()) as CampaignPlanResponse;
  } catch {
    return { status: "unavailable", message: "Serveur local injoignable : plan natif conservé." };
  }
}
