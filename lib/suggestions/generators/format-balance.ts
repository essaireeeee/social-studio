/**
 * `format_balance` : sur 30 jours de publications (au moins 5), un type de post habituel
 * (déjà publié avant) n'apparaît plus. « Aucune présentation de combattant publiée depuis
 * 30 jours. »
 */
import { addDays } from "@/lib/calendar/time";
import { getCategory } from "@/lib/categories/registry";
import { clamp, publicationLabel, since } from "../context";
import { BALANCE_MIN_POSTS, BALANCE_WINDOW_DAYS } from "../rules";
import { publicationSource } from "../sources";
import type { Candidate, Generator, Publication } from "../types";

interface Watched {
  id: string;
  /** « Aucune présentation de combattant publiée ». */
  none: string;
  title: string;
  test: (p: Publication) => boolean;
  categoryId: string;
}

const WATCHED: Watched[] = [
  {
    id: "fighter_intro",
    none: "Aucune présentation de combattant publiée",
    title: "Publier une présentation de combattant",
    test: (p) => p.categoryId === "daily_fighter_intro",
    categoryId: "daily_fighter_intro",
  },
  {
    id: "retro",
    none: "Aucune rétrospective publiée",
    title: "Publier une rétrospective",
    test: (p) => p.categoryId === "daily_retro",
    categoryId: "daily_retro",
  },
  {
    id: "media",
    none: "Aucun relais média publié",
    title: "Relayer une présence dans les médias",
    test: (p) => getCategory(p.categoryId)?.group === "media",
    categoryId: "media_fighter_news",
  },
];

export const formatBalance: Generator = (ctx) => {
  const from = addDays(ctx.today, -BALANCE_WINDOW_DAYS);
  const recent = ctx.publications.filter((p) => p.day > from);
  if (recent.length < BALANCE_MIN_POSTS) return [];
  const out: Candidate[] = [];
  for (const w of WATCHED) {
    if (recent.some(w.test)) continue;
    // Seulement un type déjà présent dans vos publications : c'est un manque, pas une mode.
    const last = ctx.publications.find(w.test);
    if (!last) continue;
    const ago = since(ctx, last.day);
    out.push({
      kind: "format_balance",
      dedupeKey: `format_balance:${w.id}:${ctx.today.slice(0, 7)}`,
      title: w.title,
      why: `${w.none} depuis ${BALANCE_WINDOW_DAYS} jours, sur ${recent.length} posts publiés. Dernier : ${publicationLabel(last).toLowerCase()}.`,
      sources: [publicationSource(last)],
      mode: "daily",
      categoryId: w.categoryId,
      platforms: ["instagram", "facebook"],
      suggestedDate: ctx.today,
      briefDraft: { mode: "daily", categoryId: w.categoryId },
      signals: {
        urgency: 5,
        gap: clamp(ago / 4, 0, 25),
        importance: 6,
        balance: 10,
        freshness: 3,
      },
    });
  }
  return out;
};
