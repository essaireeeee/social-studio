"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { eventItems } from "@/lib/calendar/items";
import { DEFAULT_TIME_ZONE } from "@/lib/calendar/time";
import type { CalendarPrefs, HexEvent, Settings } from "@/types/domain";
import type { CalendarItem, Campaign, Reminder } from "@/types/v2";
import { useRepository } from "./useRepository";

export interface CalendarData {
  /** Éléments enregistrés. */
  stored: CalendarItem[];
  /** Éléments enregistrés et événements des fiches (lecture seule). */
  items: CalendarItem[];
  reminders: Reminder[];
  events: HexEvent[];
  campaigns: Campaign[];
  settings: Settings;
  prefs: CalendarPrefs;
  timeZone: string;
}

/** Données du calendrier, en direct. `undefined` : chargement. */
export function useCalendarData(): CalendarData | undefined {
  const repository = useRepository();
  const raw = useLiveQuery(async () => {
    if (!repository) return undefined;
    const [stored, reminders, events, campaigns, settings] = await Promise.all([
      repository.calendarItems.list(),
      repository.reminders.list(),
      repository.events.list(),
      repository.campaigns.list(),
      repository.getSettings(),
    ]);
    return { stored, reminders, events, campaigns, settings };
  }, [repository]);
  return useMemo(() => {
    if (!raw) return undefined;
    const prefs = raw.settings.calendar;
    return {
      ...raw,
      items: [...raw.stored, ...eventItems(raw.events)],
      prefs,
      timeZone: prefs.timeZone || DEFAULT_TIME_ZONE,
    };
  }, [raw]);
}

/** Rappels affichés et pas encore vus : pastille de l'onglet Calendrier. */
export function usePendingReminderCount(): number {
  const repository = useRepository();
  return (
    useLiveQuery(
      async () =>
        repository
          ? (
              await repository.reminders.list({
                filter: (r) => Boolean(r.firedAt) && !r.dismissedAt,
              })
            ).length
          : 0,
      [repository],
    ) ?? 0
  );
}
