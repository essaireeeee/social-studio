"use client";

import { ChevronLeft, ChevronRight, Download, ListFilter, Settings2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { CALENDAR_VIEWS, type CalendarView } from "@/lib/calendar/views";

/** Vues, période, navigation, filtres, export (section 7.2). */
export function CalendarToolbar({
  view,
  label,
  filterCount,
  onView,
  onPrev,
  onNext,
  onToday,
  onFilters,
  onExport,
}: {
  view: CalendarView;
  label: string;
  filterCount: number;
  onView: (view: CalendarView) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onFilters: () => void;
  onExport: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <Segmented
        label="Vue du calendrier"
        value={view}
        options={CALENDAR_VIEWS}
        onChange={onView}
      />
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-1 items-center sm:flex-none">
          <Button variant="ghost" size="icon" onClick={onPrev} aria-label="Période précédente">
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onNext} aria-label="Période suivante">
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
        <h2
          className="order-first min-w-0 basis-full truncate text-title-3 sm:order-none sm:flex-1 sm:basis-auto"
          aria-live="polite"
          data-testid="calendar-period"
        >
          {label}
        </h2>
        <Button variant="secondary" size="sm" onClick={onToday}>
          Aujourd&apos;hui
        </Button>
        <Button
          variant={filterCount ? "tinted" : "ghost"}
          size="icon"
          onClick={onFilters}
          aria-label={filterCount ? `Filtres (${filterCount} actifs)` : "Filtres"}
        >
          <ListFilter aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onExport}
          aria-label="Exporter la période (.ics)"
        >
          <Download aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="icon" asChild>
          <Link href="/calendar/settings" aria-label="Réglages du calendrier">
            <Settings2 aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
