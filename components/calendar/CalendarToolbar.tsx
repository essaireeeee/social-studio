"use client";

import { ChevronLeft, ChevronRight, Download, ListFilter, Settings2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { CALENDAR_VIEWS, type CalendarView } from "@/lib/calendar/views";

/**
 * En-tête du calendrier (section 7.2, refonte R6 sur le modèle de big-calendar).
 * Ordinateur : une ligne, Aujourd'hui et navigation à gauche avec la période, vues et outils
 * à droite. Téléphone : vues en haut, période, puis navigation et outils. Rien n'est plein :
 * l'action principale de l'écran reste « Nouvel élément ».
 */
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
    <div className="flex flex-wrap items-center gap-x-1 gap-y-3 border-b border-separator pb-3">
      <Button variant="secondary" size="sm" className="mr-1" onClick={onToday}>
        Aujourd&apos;hui
      </Button>
      <Button variant="ghost" size="icon" onClick={onPrev} aria-label="Période précédente">
        <ChevronLeft aria-hidden="true" />
      </Button>
      <Button variant="ghost" size="icon" onClick={onNext} aria-label="Période suivante">
        <ChevronRight aria-hidden="true" />
      </Button>
      <h2
        className="min-w-0 truncate text-title-3 max-md:-order-1 max-md:basis-full md:ml-2 md:flex-1"
        aria-live="polite"
        data-testid="calendar-period"
      >
        {label}
      </h2>
      <Segmented
        label="Vue du calendrier"
        value={view}
        options={CALENDAR_VIEWS}
        onChange={onView}
        className="max-md:-order-2 md:mr-2 md:w-auto"
      />
      {filterCount ? (
        <Button
          variant="tinted"
          size="sm"
          className="max-md:ml-auto"
          onClick={onFilters}
          aria-label={`Filtres (${filterCount} actifs)`}
        >
          <ListFilter aria-hidden="true" />
          {filterCount}
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          className="max-md:ml-auto"
          onClick={onFilters}
          aria-label="Filtres"
        >
          <ListFilter aria-hidden="true" />
        </Button>
      )}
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
  );
}
