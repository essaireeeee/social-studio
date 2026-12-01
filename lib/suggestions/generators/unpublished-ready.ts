/**
 * `unpublished_ready` : générations validées, ni publiées ni planifiées, depuis plus de 5 jours.
 * « 3 wordings validés attendent une date. »
 */
import { getCategory } from "@/lib/categories/registry";
import { formatDate } from "@/lib/format";
import type { BriefDraft } from "@/types/v2";
import { clamp } from "../context";
import { READY_AFTER_DAYS } from "../rules";
import { generationSource } from "../sources";
import type { Generator } from "../types";

export const unpublishedReady: Generator = (ctx) => {
  const planned = new Set(ctx.calendarItems.map((i) => i.generationId).filter(Boolean));
  const limit = ctx.now.getTime() - READY_AFTER_DAYS * 86_400_000;
  const waiting = ctx.generations
    .filter((g) => g.status === "validated" && !g.publishedAt && !planned.has(g.id))
    .filter((g) => new Date(g.updatedAt).getTime() <= limit)
    .sort((a, b) => (a.updatedAt < b.updatedAt ? -1 : 1));
  const oldest = waiting[0];
  if (!oldest) return [];
  const n = waiting.length;
  const label = (id: string) => getCategory(id)?.label ?? "Wording";
  const brief: BriefDraft = {
    mode: oldest.brief.mode,
    categoryId: oldest.brief.categoryId,
    platform: oldest.brief.platform,
    fields: { ...oldest.brief.fields },
  };
  return [
    {
      kind: "unpublished_ready",
      dedupeKey: `unpublished_ready:${n}:${oldest.id}:${waiting.at(-1)!.id}`,
      title:
        n === 1 ? "1 wording validé attend une date" : `${n} wordings validés attendent une date`,
      why: `Validé${n > 1 ? "s" : ""} depuis plus de ${READY_AFTER_DAYS} jours, ni planifié${n > 1 ? "s" : ""} ni publié${n > 1 ? "s" : ""}. Le plus ancien date du ${formatDate(oldest.updatedAt)}.`,
      sources: waiting
        .slice(0, 3)
        .map((g) =>
          generationSource(g, `${label(g.brief.categoryId)} validé le ${formatDate(g.updatedAt)}`),
        ),
      mode: oldest.brief.mode,
      categoryId: oldest.brief.categoryId,
      platforms: [oldest.brief.platform],
      suggestedDate: ctx.today,
      briefDraft: brief,
      signals: {
        urgency: 12,
        gap: clamp(5 + 3 * n, 0, 25),
        importance: 8,
        balance: 0,
        freshness: 5,
      },
    },
  ];
};
