/** Appel du navigateur vers `/api/suggestions/ai` (jamais bloquant). */
import { headersFor } from "@/lib/generation/ai-client";
import type { Suggestion } from "@/types/v2";
import { refineRequest, type SuggestionsAiResponse } from "./ai";

export async function requestRefinements(
  suggestions: readonly Suggestion[],
  provider: "anthropic" | "openai",
): Promise<SuggestionsAiResponse> {
  try {
    const response = await fetch("/api/suggestions/ai", {
      method: "POST",
      headers: headersFor(provider),
      body: JSON.stringify(refineRequest(suggestions, provider)),
      cache: "no-store",
    });
    if (!response.ok) return { status: "unavailable", message: "Idées non transmises à l'IA." };
    return (await response.json()) as SuggestionsAiResponse;
  } catch {
    return { status: "unavailable", message: "Serveur local injoignable : idées inchangées." };
  }
}
