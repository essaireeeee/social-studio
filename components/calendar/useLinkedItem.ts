"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useRepository } from "@/hooks/useRepository";
import { useStudioStore } from "@/stores/studio.store";
import type { CalendarItem } from "@/types/v2";

/** Élément du calendrier ouvert dans le Studio pour le mode courant (section 7.6). */
export function useLinkedItem(): { item: CalendarItem | undefined; unlink: () => void } {
  const repository = useRepository();
  const id = useStudioStore((s) => s.calendarItemIds[s.mode]);
  const item = useLiveQuery(
    async () => (repository && id ? await repository.calendarItems.get(id) : undefined),
    [repository, id],
  );
  return { item, unlink: () => useStudioStore.getState().setCalendarItem(undefined) };
}
