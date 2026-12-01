import { readJsonBody, reply } from "@/lib/ai/http";
import { SuggestionsAiRequestSchema } from "@/lib/suggestions/ai";
import { refineSuggestions } from "@/lib/suggestions/ai.server";

/**
 * « Affiner avec l'IA » (section 9.6) : reformulation des titres et angle de storytelling,
 * sans fait nouveau. Jamais bloquant : une IA absente ou en échec renvoie un statut.
 */
export async function POST(request: Request): Promise<Response> {
  const parsed = SuggestionsAiRequestSchema.safeParse(await readJsonBody(request));
  if (!parsed.success)
    return reply({ error: "invalid_request", message: "Suggestions invalides." }, 400);
  return reply(await refineSuggestions(parsed.data, request.headers, request.signal));
}
