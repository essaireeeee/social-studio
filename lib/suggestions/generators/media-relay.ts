/**
 * `media_relay` : présence médiatique saisie sans relais publié ni prévu autour de sa date.
 * - fiche événement : journée média, conférence de presse ou entraînement public confirmés ;
 * - calendrier : rappel dont le titre annonce un passage média (« Passage TV de X »).
 * Relais : post publié ou prévu de la veille au surlendemain, lié à l'événement ou d'une
 * catégorie Médias.
 */
import { MILESTONE_LABELS } from "@/lib/campaign/labels";
import { whenLabel } from "@/lib/calendar/labels";
import { addDays, dayOf, type DayKey } from "@/lib/calendar/time";
import { getCategory } from "@/lib/categories/registry";
import type { HexEvent } from "@/types/domain";
import type { CalendarItem } from "@/types/v2";
import { clamp, eventLabel, freshness, plannedBetween, until } from "../context";
import { calendarSource, eventSource } from "../sources";
import type { Candidate, Generator, SuggestionContext } from "../types";

const PRESENCE_TYPES = new Set(["media_day", "press_conference", "open_workout"]);
const MEDIA_WORDS =
  /\b(tv|t[ée]l[ée]|radio|interview|podcast|plateau|[ée]mission|m[ée]dias?|presse|youtube)\b/i;

const isMedia = (categoryId?: string) => getCategory(categoryId ?? "")?.group === "media";

function relayed(ctx: SuggestionContext, day: DayKey, eventId?: string): boolean {
  const from = addDays(day, -1);
  const to = addDays(day, 2);
  const linked = (category?: string, event?: string) =>
    isMedia(category) || (eventId !== undefined && event === eventId);
  return (
    ctx.publications.some((p) => p.day >= from && p.day <= to && linked(p.categoryId, p.eventId)) ||
    plannedBetween(ctx, from, to, (i) => i.type !== "reminder" && linked(i.categoryId, i.eventId))
      .length > 0
  );
}

const inWindow = (ctx: SuggestionContext, day: DayKey) =>
  day >= addDays(ctx.today, -2) && day <= addDays(ctx.today, 7);

function candidate(
  ctx: SuggestionContext,
  day: DayKey,
  key: string,
  what: string,
  sources: Candidate["sources"],
  event?: HexEvent,
): Candidate {
  const left = until(ctx, day);
  const when = whenLabel(day, undefined, ctx.today);
  return {
    kind: "media_relay",
    dedupeKey: `media_relay:${key}`,
    title: `Relayer : ${what}`,
    why: `${what.charAt(0).toUpperCase()}${what.slice(1)} ${left < 0 ? `(${when})` : when} : pas de relais ${left < 0 ? "publié" : "prévu"}.`,
    sources,
    mode: "daily",
    categoryId: "comm_news",
    platforms: ["instagram", "facebook"],
    suggestedDate: left < 0 ? ctx.today : day,
    briefDraft: {
      mode: "daily",
      categoryId: "comm_news",
      ...(event ? { fields: { event: eventLabel(event) } } : {}),
    },
    signals: {
      urgency: left < 0 ? 34 : clamp(30 - 3 * left, 0, 40),
      gap: 12,
      importance: 10,
      balance: 2,
      freshness: event ? freshness(event.updatedAt, ctx.now) : 5,
    },
  };
}

export const mediaRelay: Generator = (ctx) => {
  const out: Candidate[] = [];
  for (const event of ctx.events) {
    for (const m of event.milestones) {
      if (!PRESENCE_TYPES.has(m.type) || !m.confirmed || !m.date) continue;
      const day = dayOf(m.date, ctx.timeZone);
      if (!inWindow(ctx, day) || relayed(ctx, day, event.id)) continue;
      const what = `${MILESTONE_LABELS[m.type]} de ${eventLabel(event)}`;
      out.push(candidate(ctx, day, `${event.id}:${m.type}`, what, [eventSource(event)], event));
    }
  }
  const reminders = ctx.planned.filter(
    (p): p is { item: CalendarItem; day: DayKey } =>
      p.item.type === "reminder" && MEDIA_WORDS.test(p.item.title),
  );
  for (const { item, day } of reminders) {
    if (!inWindow(ctx, day) || relayed(ctx, day, item.eventId)) continue;
    out.push(candidate(ctx, day, item.id, item.title, [calendarSource(day, ctx.today)]));
  }
  return out;
};
