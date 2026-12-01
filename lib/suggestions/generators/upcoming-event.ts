/**
 * `upcoming_event` : événement dans les 45 jours, rythme de posts sur lui sous le seuil
 * (dernier post publié ou prévu trop ancien). « HEXAGONE MMA 14 dans 18 jours : dernier post
 * événement il y a 9 jours. »
 */
import { addDays } from "@/lib/calendar/time";
import {
  clamp,
  daysAgo,
  eventLabel,
  freshness,
  inDays,
  lastPublication,
  plannedBetween,
  since,
  until,
  upcomingEvents,
} from "../context";
import { EVENT_HORIZON_DAYS, eventPostGap } from "../rules";
import { eventSource, publicationSource } from "../sources";
import type { Candidate, Generator } from "../types";

/** Tranches de temps restant : une idée refusée revient à la tranche suivante. */
const band = (daysLeft: number) =>
  daysLeft > 30 ? "j45" : daysLeft > 14 ? "j30" : daysLeft > 7 ? "j14" : "j7";

export const upcomingEvent: Generator = (ctx) => {
  const out: Candidate[] = [];
  for (const { event, day } of upcomingEvents(ctx, EVENT_HORIZON_DAYS)) {
    const daysLeft = until(ctx, day);
    const maxGap = eventPostGap(daysLeft);
    const last = lastPublication(ctx, (p) => p.eventId === event.id);
    const lastAgo = last ? since(ctx, last.day) : undefined;
    if (lastAgo !== undefined && lastAgo <= maxGap) continue;
    // Un post déjà prévu dans le délai suffit à tenir le rythme.
    const next = plannedBetween(
      ctx,
      ctx.today,
      addDays(ctx.today, maxGap),
      (i) => i.eventId === event.id,
    );
    if (next.length) continue;

    const label = eventLabel(event);
    const countdown = Boolean(last) && daysLeft >= 1;
    out.push({
      kind: "upcoming_event",
      dedupeKey: `upcoming_event:${event.id}:${band(daysLeft)}`,
      title: last ? `Relancer ${label}` : `Annoncer ${label}`,
      why:
        lastAgo === undefined
          ? `${label} ${inDays(daysLeft)} : aucun post sur l'événement enregistré.`
          : `${label} ${inDays(daysLeft)} : dernier post sur l'événement ${daysAgo(lastAgo)}.`,
      sources: [eventSource(event), ...(last ? [publicationSource(last)] : [])],
      mode: "daily",
      categoryId: countdown ? "daily_countdown" : "daily_event_announce",
      platforms: ["instagram", "facebook"],
      suggestedDate: ctx.today,
      briefDraft: {
        mode: "daily",
        categoryId: countdown ? "daily_countdown" : "daily_event_announce",
        fields: countdown ? { event: label, daysLeft: String(daysLeft) } : { event: label },
      },
      signals: {
        urgency: clamp(40 * (1 - daysLeft / EVENT_HORIZON_DAYS), 0, 40),
        gap: lastAgo === undefined ? 25 : clamp((25 * lastAgo) / (2 * maxGap), 0, 25),
        importance: 14,
        balance: 0,
        freshness: freshness(event.updatedAt, ctx.now),
      },
    });
  }
  return out;
};
