/** Appel du fournisseur IA pour affiner les suggestions (section 9.6). Code serveur. */
import { extractJson } from "@/lib/ai/adapter";
import { redact, resolveKeyContext, safeLog } from "@/lib/ai/keys";
import { getAdapter, getDriver } from "@/lib/ai/registry";
import { AiRefinementsSchema, type SuggestionsAiRequest, type SuggestionsAiResponse } from "./ai";

export const SUGGESTIONS_SYSTEM = [
  "Tu aides le community manager d'une ligue française de MMA à choisir ses prochaines publications.",
  "Pour chaque idée, reformule le titre en une phrase courte et directe, et propose un angle de storytelling en une phrase.",
  "Interdits : aucun fait, chiffre, date, horaire, résultat, palmarès ou citation absent de l'idée et de ses sources. Ne change pas le sujet de l'idée.",
  'Réponds en JSON : {"suggestions":[{"id":"…","title":"…","angle":"…"}]}.',
].join("\n");

const inTag = (s: string) => s.replace(/[<>]/g, "");

export async function refineSuggestions(
  request: SuggestionsAiRequest,
  headers: Headers,
  signal?: AbortSignal,
): Promise<SuggestionsAiResponse> {
  const { provider } = request;
  const adapter = getAdapter(provider);
  const ctx = resolveKeyContext(provider, headers, {
    defaultModel: getDriver(provider).defaultModel,
  });
  if (!adapter.isConfigured(ctx))
    return { status: "disabled", message: `${adapter.label} n'est pas configuré.` };
  const timeout = AbortSignal.timeout(ctx.timeoutMs);
  try {
    const raw = await getDriver(provider).complete(
      {
        system: SUGGESTIONS_SYSTEM,
        user: `<idees>${inTag(JSON.stringify(request.suggestions))}</idees>`,
        formatName: "suggestions_refine",
        schema: AiRefinementsSchema,
        maxTokens: 2_000,
        effort: "low",
      },
      ctx,
      signal ? AbortSignal.any([signal, timeout]) : timeout,
    );
    const parsed = AiRefinementsSchema.safeParse(JSON.parse(extractJson(raw)));
    if (!parsed.success)
      return { status: "unavailable", message: "Réponse de l'IA illisible : idées inchangées." };
    return { status: "ok", refinements: parsed.data };
  } catch (error) {
    safeLog("warn", "suggestions.ai.unavailable", {
      provider,
      reason: redact(error instanceof Error ? error.name : "inconnu", [ctx.apiKey]),
    });
    return { status: "unavailable", message: "IA indisponible : idées inchangées." };
  }
}
