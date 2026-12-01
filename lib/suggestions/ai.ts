/**
 * « Affiner avec l'IA » (section 9.6) : contrat de `/api/suggestions/ai` et application pure.
 * L'IA reformule le titre et propose un angle de storytelling, sans fait nouveau : une
 * reformulation qui contient une date, un horaire ou un nombre absent de la suggestion est
 * écartée. Les sources restent celles du moteur natif.
 */
import { z } from "zod";
import { withinFacts } from "@/lib/campaign/ai";
import type { Suggestion } from "@/types/v2";

const text = (max: number) => z.string().trim().max(max);

export const SuggestionsAiRequestSchema = z.object({
  provider: z.enum(["anthropic", "openai"]),
  suggestions: z
    .array(
      z.object({
        id: text(100).min(1),
        kind: text(40),
        title: text(300).min(1),
        why: text(600),
        sources: z.array(text(300)).max(10),
      }),
    )
    .min(1)
    .max(20),
});
export type SuggestionsAiRequest = z.infer<typeof SuggestionsAiRequestSchema>;

export const AiRefinementsSchema = z.object({
  suggestions: z
    .array(z.object({ id: text(100), title: text(160).min(1), angle: text(300).min(1) }))
    .max(20)
    .default(() => []),
});
export type AiRefinements = z.infer<typeof AiRefinementsSchema>;

export interface SuggestionsAiResponse {
  status: "ok" | "disabled" | "unavailable";
  refinements?: AiRefinements;
  message?: string;
}

export function refineRequest(
  suggestions: readonly Suggestion[],
  provider: "anthropic" | "openai",
): SuggestionsAiRequest {
  return {
    provider,
    suggestions: suggestions.slice(0, 20).map((s) => ({
      id: s.id,
      kind: s.kind,
      title: s.title,
      why: s.why,
      sources: s.sources.map((x) => x.label),
    })),
  };
}

/** Reformulations acceptées (titre et angle sans fait nouveau), et nombre d'écartées. */
export function applyRefinements(
  suggestions: readonly Suggestion[],
  refinements: AiRefinements,
): { updated: Suggestion[]; rejected: number } {
  const updated: Suggestion[] = [];
  let rejected = 0;
  for (const r of refinements.suggestions) {
    const s = suggestions.find((x) => x.id === r.id);
    if (!s) continue;
    const allowed = [s.title, s.why, ...s.sources.map((x) => x.label)].join(" ");
    if (!withinFacts(r.title, allowed) || !withinFacts(r.angle, allowed)) {
      rejected += 1;
      continue;
    }
    updated.push({ ...s, refined: { title: r.title, angle: r.angle } });
  }
  return { updated, rejected };
}
