"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useRepository } from "@/hooks/useRepository";
import type { Fighter, HexEvent, Wording } from "@/types/domain";

export interface LibraryData {
  wordings: Wording[];
  fighters: Fighter[];
  events: HexEvent[];
  /** Fuseau d'affichage (réglages du calendrier). */
  timeZone: string;
}

/** Bibliothèque, combattants et événements, mis à jour en direct. `undefined` au chargement. */
export function useLibraryData(): LibraryData | undefined {
  const repository = useRepository();
  return useLiveQuery(async () => {
    if (!repository) return undefined;
    const [wordings, fighters, events, settings] = await Promise.all([
      repository.wordings.list(),
      repository.fighters.list(),
      repository.events.list(),
      repository.getSettings(),
    ]);
    return { wordings, fighters, events, timeZone: settings.calendar.timeZone };
  }, [repository]);
}
