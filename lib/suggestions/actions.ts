/**
 * Actions d'une carte de suggestion (section 9.6) : Rédiger (acceptée), Planifier (élément
 * « idée » du calendrier à la date suggérée), Plus tard, Ignorer (avec motif facultatif).
 */
import { saveItem } from "@/lib/calendar/actions";
import { addDays, todayKey, toUtcIso, weekdayIndex, type DayKey } from "@/lib/calendar/time";
import { DEFAULT_PREFERRED_TIMES } from "@/lib/campaign/planner";
import type { DataRepository } from "@/lib/database/repository";
import type { CalendarPrefs } from "@/types/domain";
import type { CalendarItem, Suggestion } from "@/types/v2";
import type { DismissReason } from "./engine";

export type SnoozeChoice = "tomorrow" | "three_days" | "next_week";

/** Jour de retour : demain, dans 3 jours, lundi prochain. */
export function snoozeDay(choice: SnoozeChoice, today: DayKey): DayKey {
  if (choice === "tomorrow") return addDays(today, 1);
  if (choice === "three_days") return addDays(today, 3);
  return addDays(today, 7 - weekdayIndex(today));
}

export async function snoozeSuggestion(
  repository: DataRepository,
  s: Suggestion,
  choice: SnoozeChoice,
  options: { now: Date; timeZone: string },
): Promise<DayKey> {
  const day = snoozeDay(choice, todayKey(options.now, options.timeZone));
  await repository.suggestions.put({
    ...s,
    status: "snoozed",
    snoozedUntil: toUtcIso(day, "00:00", options.timeZone),
  });
  return day;
}

export async function dismissSuggestion(
  repository: DataRepository,
  s: Suggestion,
  reason: DismissReason | undefined,
  now: Date,
) {
  await repository.suggestions.put({
    ...s,
    status: "dismissed",
    dismissedAt: now.toISOString(),
    ...(reason ? { dismissReason: reason } : {}),
  });
}

/** Annule un refus ou un report (bannière « Annuler »). */
export async function restoreSuggestion(repository: DataRepository, previous: Suggestion) {
  await repository.suggestions.put(previous);
}

/** Idées affichées sur l'écran Idées : « nouvelles » jusqu'à la visite suivante. */
export async function markSeen(repository: DataRepository, ids: readonly string[]) {
  for (const id of ids) {
    const current = await repository.suggestions.get(id);
    if (current?.status === "new") await repository.suggestions.put({ ...current, status: "seen" });
  }
}

export async function acceptSuggestion(repository: DataRepository, s: Suggestion) {
  await repository.suggestions.put({ ...s, status: "accepted" });
}

/** Élément « idée » du calendrier, à la date suggérée et à l'heure préférée de la plateforme. */
export function suggestionItem(
  s: Suggestion,
  options: { now: Date; prefs: Pick<CalendarPrefs, "timeZone" | "preferredTimes">; id: string },
): CalendarItem {
  const tz = options.prefs.timeZone;
  const today = todayKey(options.now, tz);
  const day = s.suggestedDate && s.suggestedDate >= today ? s.suggestedDate.slice(0, 10) : today;
  const platform = s.platforms[0];
  const times = (platform && options.prefs.preferredTimes[platform]) || [
    ...DEFAULT_PREFERRED_TIMES,
  ];
  const time = times.at(-1)!;
  const fighterIds = s.sources.filter((x) => x.type === "fighter").map((x) => x.id);
  const eventId = s.sources.find((x) => x.type === "event")?.id;
  const nowIso = options.now.toISOString();
  return {
    id: options.id,
    type: "post",
    status: "idea",
    title: s.refined?.title ?? s.title,
    scheduledAt: toUtcIso(day, time, tz),
    allDay: false,
    platforms: s.platforms,
    mode: s.mode,
    categoryId: s.categoryId,
    briefDraft: s.briefDraft,
    ...(s.briefDraft.campaign ? { campaignId: s.briefDraft.campaign.campaignId } : {}),
    ...(eventId ? { eventId } : {}),
    fighterIds,
    notes: s.why,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function planSuggestion(
  repository: DataRepository,
  s: Suggestion,
  options: { now: Date; prefs: CalendarPrefs },
): Promise<CalendarItem> {
  const item = suggestionItem(s, { ...options, id: crypto.randomUUID() });
  const stored = await saveItem(repository, item, {
    offsets: [],
    now: options.now,
    timeZone: options.prefs.timeZone,
  });
  await acceptSuggestion(repository, s);
  return stored;
}
