"use client";

import { CalendarDays, X } from "lucide-react";
import { useCalendarData } from "@/hooks/useCalendarData";
import { useNow } from "@/hooks/useNow";
import { linkLabel } from "@/lib/calendar/studio-link";
import { todayKey } from "@/lib/calendar/time";
import { useLinkedItem } from "./useLinkedItem";

/**
 * Bandeau du Studio quand un élément du calendrier a été ouvert (section 7.6) :
 * « Pour : Présentation de X, jeudi 18 h ». La variante s'enregistre dans l'élément.
 */
export function CalendarLinkBanner() {
  const { item, unlink } = useLinkedItem();
  const data = useCalendarData();
  const now = useNow(60_000);
  if (!item || !data || !now) return null;
  const label = linkLabel(item, todayKey(now, data.timeZone), data.timeZone);
  return (
    <div
      className="flex items-center gap-2 rounded-lg border border-separator bg-fill/40 px-3 py-2 text-subheadline"
      data-testid="calendar-link-banner"
    >
      <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <p className="min-w-0 flex-1">
        <span className="font-semibold">Pour :</span> {label}
      </p>
      <button
        type="button"
        onClick={unlink}
        aria-label="Ne plus lier ce brief à l'élément du calendrier"
        className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-fill pointer-coarse:size-11"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
