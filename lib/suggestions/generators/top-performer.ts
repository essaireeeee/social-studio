/**
 * `top_performer` : uniquement avec des statistiques saisies ou importées. Catégorie dont la
 * médiane des likes dépasse nettement celle de tous les posts mesurés, avec au moins 8 posts
 * mesurés dans la catégorie (section 9.3). « Vos posts "Face-off" font 1,8× la médiane des
 * likes (12 posts mesurés). »
 */
import { getCategory } from "@/lib/categories/registry";
import { measuredPosts, median } from "@/lib/engagement/stats";
import { clamp, lastPublication, since } from "../context";
import { MIN_MEASURED_POSTS, TOP_PERFORMER_RATIO } from "../rules";
import { publicationSource } from "../sources";
import type { Candidate, Generator } from "../types";

const RATIO = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

export const topPerformer: Generator = (ctx) => {
  const measured = measuredPosts(ctx.wordings, ctx.engagement, "likes");
  if (measured.length < MIN_MEASURED_POSTS) return [];
  const overall = median(measured.map((m) => m.value));
  if (overall <= 0) return [];
  const byCategory = new Map<string, typeof measured>();
  for (const m of measured) {
    byCategory.set(m.wording.categoryId, [...(byCategory.get(m.wording.categoryId) ?? []), m]);
  }
  const out: Candidate[] = [];
  for (const [categoryId, posts] of byCategory) {
    if (posts.length < MIN_MEASURED_POSTS) continue;
    const ratio = median(posts.map((m) => m.value)) / overall;
    if (ratio < TOP_PERFORMER_RATIO) continue;
    const category = getCategory(categoryId);
    if (!category) continue;
    const best = [...posts].sort((a, b) => b.value - a.value)[0]!;
    const last = lastPublication(ctx, (p) => p.categoryId === categoryId);
    const bestPublication = ctx.publications.find((p) => p.id === best.wording.id);
    out.push({
      kind: "top_performer",
      dedupeKey: `top_performer:${categoryId}:${ctx.today.slice(0, 7)}`,
      title: `Refaire un post « ${category.label} »`,
      why: `Vos posts « ${category.label} » font ${RATIO.format(ratio)}× la médiane des likes (${posts.length} posts mesurés).`,
      sources: bestPublication
        ? [publicationSource(bestPublication)]
        : [{ type: "wording", id: best.wording.id, label: `Meilleur post « ${category.label} »` }],
      mode: category.mode,
      categoryId,
      platforms: [best.wording.platform],
      suggestedDate: ctx.today,
      briefDraft: { mode: category.mode, categoryId },
      signals: {
        urgency: 5,
        gap: last ? clamp(since(ctx, last.day) / 2, 0, 25) : 10,
        importance: 10,
        balance: 4,
        freshness: 4,
      },
    });
  }
  return out;
};
