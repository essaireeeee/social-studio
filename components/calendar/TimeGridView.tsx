"use client";

import { useEffect, useRef } from "react";
import { relativeDay, WEEKDAYS } from "@/lib/calendar/labels";
import { minutesOfDay, timeFromMinutes, weekdayIndex, type DayKey } from "@/lib/calendar/time";
import { layoutDay, type CalendarEntry } from "@/lib/calendar/views";
import { cn } from "@/lib/utils";
import { Droppable } from "./Droppable";
import { EntryButton, type KeyMove } from "./EntryButton";

const HOUR_PX = 48;

interface TimeGridViewProps {
  days: DayKey[];
  today: DayKey;
  byDay: Map<DayKey, CalendarEntry[]>;
  startHour: number;
  endHour: number;
  timeZone: string;
  /** Instant courant (ligne rouge), `null` avant le premier rendu client. */
  now: Date | null;
  onCreate: (day: DayKey, time?: string) => void;
  onOpen: (entry: CalendarEntry) => void;
  onKeyMove: (entry: CalendarEntry, move: KeyMove) => void;
}

/**
 * Vues Semaine et Jour (section 7.2) : colonnes de jours, lignes d'heures (7 h à 24 h par
 * défaut), blocs positionnés, ligne rouge de l'heure actuelle. Sur mobile, la semaine défile
 * horizontalement, un jour par écran.
 */
export function TimeGridView({
  days,
  today,
  byDay,
  startHour,
  endHour,
  timeZone,
  now,
  onCreate,
  onOpen,
  onKeyMove,
}: TimeGridViewProps) {
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const single = days.length === 1;
  const nowMinutes = now ? minutesOfDay(now.toISOString(), timeZone) - startHour * 60 : -1;
  const showNow = nowMinutes >= 0 && nowMinutes < (endHour - startHour) * 60;
  const scroller = useRef<HTMLDivElement>(null);
  const focusDay = days.includes(today) ? today : days[0];

  // Sur mobile, la semaine défile d'un jour à l'autre : elle s'ouvre sur aujourd'hui.
  useEffect(() => {
    const container = scroller.current;
    const column = container?.querySelector<HTMLElement>(`[data-column="${focusDay}"]`);
    if (!container || !column || container.scrollWidth <= container.clientWidth) return;
    container.scrollLeft = column.offsetLeft - 48;
  }, [focusDay]);

  return (
    <div className="overflow-hidden rounded-lg border border-separator bg-surface">
      <div
        ref={scroller}
        className={cn(
          "flex",
          !single && "snap-x snap-mandatory overflow-x-auto md:overflow-visible",
        )}
      >
        {/* Colonne des heures. */}
        <div className="sticky left-0 z-10 w-12 shrink-0 bg-surface" aria-hidden="true">
          <div className="h-[72px] border-b-[0.5px] border-separator" />
          {hours.map((h) => (
            <div key={h} className="relative h-12 text-right">
              <span className="absolute -top-2 right-1.5 text-[11px] text-muted-foreground tabular-nums">
                {h} h
              </span>
            </div>
          ))}
        </div>
        {days.map((day) => {
          const entries = byDay.get(day) ?? [];
          const allDay = entries.filter((e) => !e.time);
          const blocks = layoutDay(entries, startHour, endHour, timeZone);
          return (
            <section
              key={day}
              data-column={day}
              aria-label={relativeDay(day, today)}
              className={cn(
                "min-w-0 flex-1 border-l-[0.5px] border-separator",
                !single && "min-w-[calc(100vw-5rem)] snap-start md:min-w-0",
              )}
            >
              <header className="flex h-[72px] flex-col border-b-[0.5px] border-separator">
                <div className="flex items-baseline justify-center gap-1 py-1">
                  <span className="text-footnote text-muted-foreground">
                    {WEEKDAYS[weekdayIndex(day)]!.slice(0, 3)}.
                  </span>
                  <span
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full text-headline tabular-nums",
                      day === today && "bg-label font-semibold text-bg",
                    )}
                  >
                    {Number(day.slice(8))}
                  </span>
                </div>
                <Droppable
                  id={`day:${day}`}
                  className="flex min-h-6 flex-1 flex-col gap-0.5 overflow-hidden px-0.5"
                  aria-label="Journée entière"
                >
                  {allDay.map((entry) => (
                    <EntryButton
                      key={entry.key}
                      entry={entry}
                      variant="chip"
                      verticalStep="day"
                      onOpen={onOpen}
                      onKeyMove={onKeyMove}
                    />
                  ))}
                </Droppable>
              </header>
              <div className="relative" style={{ height: hours.length * HOUR_PX }}>
                {hours.map((h) => (
                  <Droppable
                    key={h}
                    id={`slot:${day}:${h}`}
                    className="h-12 cursor-pointer border-b-[0.5px] border-separator/60"
                    onClick={(event) => {
                      if (event.target === event.currentTarget)
                        onCreate(day, timeFromMinutes(h * 60));
                    }}
                    aria-label={`${relativeDay(day, today)}, ${h} h : créer un élément`}
                  />
                ))}
                {blocks.map((block) => (
                  <EntryButton
                    key={block.entry.key}
                    entry={block.entry}
                    variant="block"
                    verticalStep="hour"
                    onOpen={onOpen}
                    onKeyMove={onKeyMove}
                    style={{
                      top: (block.top / 60) * HOUR_PX,
                      height: Math.max((block.height / 60) * HOUR_PX - 2, 20),
                      left: `calc(${(block.lane / block.lanes) * 100}% + 2px)`,
                      width: `calc(${100 / block.lanes}% - 4px)`,
                    }}
                  />
                ))}
                {showNow && day === today ? (
                  <div
                    aria-hidden="true"
                    data-testid="now-line"
                    className="pointer-events-none absolute inset-x-0 z-20 h-0.5 bg-danger-fill before:absolute before:-top-1 before:-left-1 before:size-2.5 before:rounded-full before:bg-danger-fill"
                    style={{ top: (nowMinutes / 60) * HOUR_PX }}
                  />
                ) : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
