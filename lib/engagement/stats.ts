/**
 * Statistiques d'engagement (section 9.3) : uniquement saisies ou importées par le CM, jamais
 * récupérées en ligne. Un post « mesuré » est un wording réel publié avec au moins un relevé.
 */
import type { Wording } from "@/types/domain";
import type { Engagement } from "@/types/v2";

export type EngagementMetric = "likes" | "comments" | "shares" | "saves" | "views" | "reach";

export const METRIC_LABELS: Record<EngagementMetric, string> = {
  likes: "J'aime",
  comments: "Commentaires",
  shares: "Partages",
  saves: "Enregistrements",
  views: "Vues",
  reach: "Portée",
};

export const METRICS = Object.keys(METRIC_LABELS) as EngagementMetric[];

export function median(values: readonly number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(mid)]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** Dernier relevé de chaque wording. */
export function latestByWording(engagement: readonly Engagement[]): Map<string, Engagement> {
  const latest = new Map<string, Engagement>();
  for (const e of engagement) {
    const current = latest.get(e.wordingId);
    if (!current || e.recordedAt > current.recordedAt) latest.set(e.wordingId, e);
  }
  return latest;
}

/** Posts réels publiés dont le dernier relevé renseigne la mesure. */
export function measuredPosts(
  wordings: readonly Wording[],
  engagement: readonly Engagement[],
  metric: EngagementMetric,
): { wording: Wording; value: number }[] {
  const latest = latestByWording(engagement);
  const out: { wording: Wording; value: number }[] = [];
  for (const w of wordings) {
    if (w.isDemo || w.status !== "published") continue;
    const value = latest.get(w.id)?.[metric];
    if (typeof value === "number") out.push({ wording: w, value });
  }
  return out;
}
