"use client";

import { TriangleAlert } from "lucide-react";
import { PLATFORM_LABELS, itemTone } from "@/lib/calendar/items";
import { relativeDay, WEEKDAYS, WEEKDAYS_SHORT } from "@/lib/calendar/labels";
import { monthGrid, sameMonth, type DayKey } from "@/lib/calendar/time";
import type { CalendarEntry } from "@/lib/calendar/views";
import type { Platform } from "@/types/domain";
import { cn } from "@/lib/utils";
import { Droppable } from "./Droppable";
import { EntryButton, type KeyMove } from "./EntryButton";
import { TONE_DOT } from "./tones";

const MAX_CHIPS = 3;

interface MonthViewProps {
  anchor: DayKey;
  today: DayKey;
  byDay: Map<DayKey, CalendarEntry[]>;
  overload: Map<DayKey, Platform[]>;
  selected: DayKey;
  onSelect: (day: DayKey) => void;
  onCreate: (day: DayKey) => void;
  onOpen: (entry: CalendarEntry) => void;
  onKeyMove: (entry: CalendarEntry, move: KeyMove) => void;
}

/**
 * Vue Mois (section 7.2) : grille de 7 colonnes, semaine du lundi. Sur mobile, comme
 * Calendrier iOS : grille compacte à pastilles, liste du jour choisi en dessous.
 */
export function MonthView({
  anchor,
  today,
  byDay,
  overload,
  selected,
  onSelect,
  onCreate,
  onOpen,
  onKeyMove,
}: MonthViewProps) {
  const weeks = monthGrid(anchor);
  const selectedEntries = byDay.get(selected) ?? [];
  return (
    <div className="flex flex-col gap-4">
      <div
        role="grid"
        aria-label="Mois"
        className="overflow-hidden rounded-lg border border-separator bg-surface"
      >
        <div role="row" className="grid grid-cols-7 border-b-[0.5px] border-separator">
          {WEEKDAYS.map((day, i) => (
            <div
              key={day}
              role="columnheader"
              aria-label={day}
              className="py-1.5 text-center text-footnote text-muted-foreground"
            >
              <span className="md:hidden">{WEEKDAYS_SHORT[i]}</span>
              <span className="hidden md:inline">{day.slice(0, 3)}.</span>
            </div>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={week[0]} role="row" className="grid grid-cols-7">
            {week.map((day) => {
              const entries = byDay.get(day) ?? [];
              const over = overload.get(day);
              const isToday = day === today;
              return (
                <Droppable
                  key={day}
                  id={`day:${day}`}
                  role="gridcell"
                  aria-selected={day === selected}
                  data-day={day}
                  className={cn(
                    "relative flex min-h-12 flex-col gap-0.5 border-t-[0.5px] border-l-[0.5px] border-separator p-1 first:border-l-0 md:min-h-28",
                    !sameMonth(day, anchor) && "bg-bg/60",
                  )}
                  onClick={(event) => {
                    if (event.target !== event.currentTarget) return;
                    onSelect(day);
                    if (window.matchMedia("(min-width: 768px)").matches) onCreate(day);
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(day)}
                    aria-label={`${relativeDay(day, today)}, ${entries.length} élément${entries.length > 1 ? "s" : ""}`}
                    className={cn(
                      "mx-auto flex size-7 cursor-pointer items-center justify-center rounded-full text-subheadline tabular-nums md:mx-0",
                      // Aujourd'hui : pastille pleine neutre ; jour choisi : fond gris.
                      isToday && "bg-label font-semibold text-bg",
                      day === selected && !isToday && "bg-fill font-semibold",
                      day === selected &&
                        isToday &&
                        "ring-2 ring-label-2 ring-offset-1 ring-offset-surface",
                      !sameMonth(day, anchor) && day !== selected && "text-muted-foreground",
                    )}
                  >
                    {Number(day.slice(8))}
                  </button>
                  {over ? (
                    <span
                      className="absolute top-1 right-1 text-warning"
                      title={`Surcharge : plus de posts que prévu sur ${over.map((p) => PLATFORM_LABELS[p]).join(", ")}`}
                      data-testid="overload-badge"
                    >
                      <TriangleAlert className="size-3.5" aria-hidden="true" />
                      <span className="sr-only">
                        Surcharge sur {over.map((p) => PLATFORM_LABELS[p]).join(", ")}
                      </span>
                    </span>
                  ) : null}
                  {/* Mobile : pastilles. Tablette et desktop : titres. */}
                  <div className="flex justify-center gap-0.5 md:hidden" aria-hidden="true">
                    {entries.slice(0, 4).map((e) => (
                      <span
                        key={e.key}
                        className={cn("size-1.5 rounded-full", TONE_DOT[itemTone(e.item)])}
                      />
                    ))}
                  </div>
                  <div className="hidden min-w-0 flex-col gap-0.5 md:flex">
                    {entries.slice(0, MAX_CHIPS).map((entry) => (
                      <EntryButton
                        key={entry.key}
                        entry={entry}
                        variant="chip"
                        verticalStep="week"
                        onOpen={onOpen}
                        onKeyMove={onKeyMove}
                      />
                    ))}
                    {entries.length > MAX_CHIPS ? (
                      <button
                        type="button"
                        onClick={() => onSelect(day)}
                        className="cursor-pointer px-1 text-left text-[11px] text-muted-foreground hover:text-foreground"
                      >
                        {entries.length - MAX_CHIPS} de plus
                      </button>
                    ) : null}
                  </div>
                </Droppable>
              );
            })}
          </div>
        ))}
      </div>

      <section
        aria-label={`Jour choisi : ${relativeDay(selected, today)}`}
        className="flex flex-col gap-1.5"
      >
        <h2 className="px-4 text-footnote tracking-wide text-muted-foreground uppercase">
          {relativeDay(selected, today)}
        </h2>
        <div className="flex flex-col rounded-lg border border-separator bg-surface p-1">
          {selectedEntries.length === 0 ? (
            <p className="px-3 py-3 text-subheadline text-muted-foreground">
              Rien de prévu ce jour-là.
            </p>
          ) : (
            selectedEntries.map((entry) => (
              <EntryButton
                key={entry.key}
                entry={entry}
                variant="row"
                verticalStep="week"
                onOpen={onOpen}
                onKeyMove={onKeyMove}
              />
            ))
          )}
          <button
            type="button"
            onClick={() => onCreate(selected)}
            className="min-h-11 cursor-pointer rounded-md px-3 text-left text-body text-label underline-offset-2 hover:bg-fill/60 hover:underline"
          >
            Ajouter un élément ce jour-là
          </button>
        </div>
      </section>
    </div>
  );
}
