"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { useMode } from "@/hooks/useMode";
import { draftFromItem } from "@/lib/calendar/studio-link";
import { useStudioStore } from "@/stores/studio.store";
import type { CalendarItem } from "@/types/v2";

/** « Ouvrir dans le Studio » : brief pré-rempli, élément lié (bandeau « Pour : … »). */
export function useOpenInStudio() {
  const router = useRouter();
  const { setMode } = useMode();
  return useCallback(
    (item: CalendarItem) => {
      const store = useStudioStore.getState();
      void setMode(item.mode ?? item.briefDraft?.mode ?? store.mode);
      const studio = useStudioStore.getState();
      studio.updateDraft(() => draftFromItem(item));
      studio.setGeneration(item.generationId);
      studio.setCalendarItem(item.id);
      router.push("/studio");
    },
    [router, setMode],
  );
}
