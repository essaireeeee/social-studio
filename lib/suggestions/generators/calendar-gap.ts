/**
 * `calendar_gap` : jour des 7 prochains sans assez de posts prévus, alors que le rythme
 * habituel (médiane, pour ce jour de la semaine, des 8 dernières semaines publiées) en prévoit.
 * « Rien de prévu mercredi. Vous publiez en général 1 post le mercredi. »
 */
import { WEEKDAYS, whenLabel } from "@/lib/calendar/labels";
import { addDays, weekdayIndex, type DayKey } from "@/lib/calendar/time";
import { median } from "@/lib/engagement/stats";
import type { Mode } from "@/types/domain";
import { clamp, until } from "../context";
import { GAP_LOOKAHEAD_DAYS, GAP_MAX_SUGGESTIONS, RHYTHM_WEEKS } from "../rules";
import { calendarSource } from "../sources";
import type { Candidate, Generator, SuggestionContext } from "../types";

/** Posts habituels par jour de la semaine (0 = lundi), arrondis à l'entier inférieur. */
export function weeklyRhythm(ctx: SuggestionContext): number[] {
  const counts = new Map<DayKey, number>();
  for (const p of ctx.publications) counts.set(p.day, (counts.get(p.day) ?? 0) + 1);
  return WEEKDAYS.map((_, weekday) => {
    // Les 8 derniers jours de ce type, hier compris au plus tard.
    let day = addDays(ctx.today, -1);
    while (weekdayIndex(day) !== weekday) day = addDays(day, -1);
    const values = Array.from(
      { length: RHYTHM_WEEKS },
      (_, i) => counts.get(addDays(day, -7 * i)) ?? 0,
    );
    return Math.floor(median(values));
  });
}

/** Catégorie la plus publiée ce jour de la semaine sur la période. */
function usualCategory(ctx: SuggestionContext, weekday: number) {
  const from = addDays(ctx.today, -7 * RHYTHM_WEEKS);
  const tally = new Map<string, { mode: Mode; categoryId: string; n: number }>();
  for (const p of ctx.publications) {
    if (p.day < from || weekdayIndex(p.day) !== weekday) continue;
    const key = `${p.mode}:${p.categoryId}`;
    const entry = tally.get(key) ?? { mode: p.mode, categoryId: p.categoryId, n: 0 };
    entry.n += 1;
    tally.set(key, entry);
  }
  return [...tally.values()].sort((a, b) => b.n - a.n)[0];
}

const posts = (n: number) => `${n} post${n > 1 ? "s" : ""}`;

export const calendarGap: Generator = (ctx) => {
  const rhythm = weeklyRhythm(ctx);
  const out: Candidate[] = [];
  for (let offset = 0; offset < GAP_LOOKAHEAD_DAYS; offset += 1) {
    const day = addDays(ctx.today, offset);
    const weekday = weekdayIndex(day);
    const usual = rhythm[weekday]!;
    if (usual < 1) continue;
    const planned =
      ctx.planned.filter((p) => p.day === day && p.item.type !== "reminder").length +
      (offset === 0 ? ctx.publications.filter((p) => p.day === day).length : 0);
    if (planned >= usual) continue;
    const category = usualCategory(ctx, weekday);
    if (!category) continue;
    const when = whenLabel(day, undefined, ctx.today);
    out.push({
      kind: "calendar_gap",
      dedupeKey: `calendar_gap:${day}`,
      title: `Prévoir un post ${when}`,
      why:
        planned === 0
          ? `Rien de prévu ${when}. Vous publiez en général ${posts(usual)} le ${WEEKDAYS[weekday]}.`
          : `${posts(planned)} prévu${planned > 1 ? "s" : ""} ${when}, vous en publiez en général ${usual} le ${WEEKDAYS[weekday]}.`,
      sources: [calendarSource(day, ctx.today)],
      mode: category.mode,
      categoryId: category.categoryId,
      platforms: ["instagram", "facebook"],
      suggestedDate: day,
      briefDraft: { mode: category.mode, categoryId: category.categoryId },
      signals: {
        urgency: clamp(30 - 4 * until(ctx, day), 0, 40),
        gap: clamp(12 * (usual - planned), 0, 25),
        importance: 6,
        balance: 0,
        freshness: 5,
      },
    });
    if (out.length >= GAP_MAX_SUGGESTIONS) break;
  }
  return out;
};
