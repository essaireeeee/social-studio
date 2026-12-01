/**
 * `result_followup` : événement terminé depuis moins de 3 jours, résultats LIVE publiés
 * (le soir même ou le lendemain, ou liés à l'événement) mais ni récap ni remerciements.
 */
import { addDays, type DayKey } from "@/lib/calendar/time";
import type { HexEvent } from "@/types/domain";
import { clamp, daysAgo, eventDay, eventLabel, freshness, plannedBetween, since } from "../context";
import { FOLLOWUP_DAYS } from "../rules";
import { eventSource } from "../sources";
import type { Candidate, Generator } from "../types";

const RECAP = new Set(["comm_thanks", "daily_retro", "comm_news"]);

export const resultFollowup: Generator = (ctx) => {
  const out: Candidate[] = [];
  const finished = ctx.events
    .map((event) => ({ event, day: eventDay(event) }))
    .filter((e): e is { event: HexEvent; day: DayKey } => Boolean(e.day))
    .filter(({ day }) => since(ctx, day) >= 1 && since(ctx, day) <= FOLLOWUP_DAYS);
  for (const { event, day } of finished) {
    const night = (d: DayKey) => d === day || d === addDays(day, 1);
    const live = ctx.publications.filter(
      (p) => p.mode === "live" && (p.eventId === event.id || (!p.eventId && night(p.day))),
    );
    if (!live.length) continue;
    const recap =
      ctx.publications.some(
        (p) => RECAP.has(p.categoryId) && p.day > day && (!p.eventId || p.eventId === event.id),
      ) ||
      plannedBetween(ctx, addDays(day, 1), addDays(ctx.today, 3), (i) =>
        RECAP.has(i.categoryId ?? ""),
      ).length > 0;
    if (recap) continue;

    const label = eventLabel(event);
    const ago = since(ctx, day);
    out.push({
      kind: "result_followup",
      dedupeKey: `result_followup:${event.id}`,
      title: `Récap et remerciements de ${label}`,
      why: `${label} terminé ${daysAgo(ago)} : ${live.length} post${live.length > 1 ? "s" : ""} LIVE publié${live.length > 1 ? "s" : ""}, ni récap ni remerciements.`,
      sources: [eventSource(event)],
      mode: "daily",
      categoryId: "comm_thanks",
      platforms: ["instagram", "facebook"],
      suggestedDate: ctx.today,
      briefDraft: { mode: "daily", categoryId: "comm_thanks", fields: { event: label } },
      signals: {
        urgency: clamp(36 - 6 * (ago - 1), 0, 40),
        gap: 20,
        importance: 16,
        balance: 0,
        freshness: freshness(event.updatedAt, ctx.now),
      },
    });
  }
  return out;
};
