/**
 * `ticketing_push` : événement à J-21, J-7 ou J-2 (à deux jours près), sans post billetterie
 * publié depuis 5 jours ni prévu d'ici là.
 */
import { whenLabel } from "@/lib/calendar/labels";
import { addDays } from "@/lib/calendar/time";
import {
  clamp,
  daysAgo,
  eventLabel,
  freshness,
  lastPublication,
  plannedBetween,
  since,
  upcomingEvents,
} from "../context";
import { EVENT_HORIZON_DAYS, TICKETING_MARKS, TICKETING_RECENT_DAYS } from "../rules";
import { eventSource, publicationSource } from "../sources";
import type { Candidate, Generator } from "../types";

const TICKETING = new Set(["daily_ticketing", "daily_last_seats"]);
const URGENCY: Record<(typeof TICKETING_MARKS)[number], number> = { 21: 24, 7: 32, 2: 38 };

export const ticketingPush: Generator = (ctx) => {
  const out: Candidate[] = [];
  for (const { event, day } of upcomingEvents(ctx, EVENT_HORIZON_DAYS)) {
    for (const mark of TICKETING_MARKS) {
      const markDay = addDays(day, -mark);
      if (ctx.today < addDays(markDay, -2) || ctx.today > addDays(markDay, 1)) continue;
      const last = lastPublication(
        ctx,
        (p) => TICKETING.has(p.categoryId) && (!p.eventId || p.eventId === event.id),
      );
      const lastAgo = last ? since(ctx, last.day) : undefined;
      if (lastAgo !== undefined && lastAgo <= TICKETING_RECENT_DAYS) continue;
      const planned = plannedBetween(
        ctx,
        ctx.today,
        addDays(markDay, 1),
        (i) => TICKETING.has(i.categoryId ?? "") && (!i.eventId || i.eventId === event.id),
      );
      if (planned.length) continue;

      const label = eventLabel(event);
      const suggested = markDay > ctx.today ? markDay : ctx.today;
      const categoryId = mark === 2 ? "daily_last_seats" : "daily_ticketing";
      out.push({
        kind: "ticketing_push",
        dedupeKey: `ticketing_push:${event.id}:${mark}`,
        title: `Relancer la billetterie de ${label}`,
        why: `${label} à J-${mark} ${whenLabel(markDay, undefined, ctx.today)} : ${
          lastAgo === undefined
            ? "aucun post billetterie enregistré."
            : `dernier post billetterie ${daysAgo(lastAgo)}.`
        }`,
        sources: [eventSource(event), ...(last ? [publicationSource(last)] : [])],
        mode: "daily",
        categoryId,
        platforms: ["instagram", "facebook"],
        suggestedDate: suggested,
        briefDraft: { mode: "daily", categoryId, fields: { event: label } },
        signals: {
          urgency: URGENCY[mark],
          gap: lastAgo === undefined ? 25 : clamp(lastAgo, 0, 25),
          importance: 14,
          balance: 0,
          freshness: freshness(event.updatedAt, ctx.now),
        },
      });
    }
  }
  return out;
};
