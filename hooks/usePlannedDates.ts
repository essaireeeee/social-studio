"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { hourLabel, longDay } from "@/lib/calendar/labels";
import { zonedParts } from "@/lib/calendar/time";
import { useRepository } from "./useRepository";

/**
 * Date de programmation de chaque génération planifiée (section 7.6) :
 * « Planifié le jeudi 3 décembre, 18 h ». Clé : identifiant de la génération.
 */
export function usePlannedDates(): Map<string, string> {
  const repository = useRepository();
  return (
    useLiveQuery(async () => {
      const planned = new Map<string, string>();
      if (!repository) return planned;
      const [items, settings] = await Promise.all([
        repository.calendarItems.list({ filter: (i) => Boolean(i.generationId && i.scheduledAt) }),
        repository.getSettings(),
      ]);
      for (const item of items.sort((a, b) => a.scheduledAt!.localeCompare(b.scheduledAt!))) {
        const { day, time } = zonedParts(item.scheduledAt!, settings.calendar.timeZone);
        const verb = item.status === "published" ? "Publié" : "Planifié";
        planned.set(
          item.generationId!,
          `${verb} le ${longDay(day)}${item.allDay ? "" : `, ${hourLabel(time)}`}`,
        );
      }
      return planned;
    }, [repository]) ?? new Map()
  );
}
