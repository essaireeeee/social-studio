"use client";

import {
  DndContext,
  pointerWithin,
  rectIntersection,
  type CollisionDetection,
} from "@dnd-kit/core";
import { useMemo, useRef, type TouchEvent } from "react";
import { weekDays, type DayKey } from "@/lib/calendar/time";
import {
  agendaGroups,
  entriesBetween,
  groupByDay,
  matchesFilters,
  overloadedDays,
  toPlan,
  type CalendarEntry,
  type CalendarFilters,
  type CalendarView,
} from "@/lib/calendar/views";
import { periodRange } from "@/lib/calendar/period";
import type { CalendarPrefs } from "@/types/domain";
import type { CalendarItem } from "@/types/v2";
import { AgendaView } from "./AgendaView";
import { MonthView } from "./MonthView";
import { ScopeSheet } from "./ScopeSheet";
import { TimeGridView } from "./TimeGridView";
import { useCalendarMoves } from "./useCalendarMoves";

const DND_ACCESSIBILITY = {
  screenReaderInstructions: {
    draggable:
      "Pour déplacer un élément au clavier : sélectionnez-le, puis Alt et les flèches. Gauche et droite : un jour ; haut et bas : une heure, ou une semaine en vue Mois.",
  },
  announcements: {
    onDragStart: () => "Élément saisi.",
    onDragOver: () => "",
    onDragEnd: () => "Élément déposé.",
    onDragCancel: () => "Déplacement annulé.",
  },
};

/** Cible sous le doigt ou le pointeur ; à défaut, la case la plus recouverte. */
const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : rectIntersection(args);
};

/** Vue active du calendrier, glisser-déposer compris. */
export function CalendarViews({
  view,
  anchor,
  today,
  now,
  items,
  filters,
  prefs,
  timeZone,
  selectedDay,
  onSelectDay,
  onSwipe,
  onOpen,
  onOpenItem,
  onCreate,
}: {
  view: CalendarView;
  anchor: DayKey;
  today: DayKey;
  now: Date;
  items: readonly CalendarItem[];
  filters: CalendarFilters;
  prefs: CalendarPrefs;
  timeZone: string;
  selectedDay: DayKey;
  onSelectDay: (day: DayKey) => void;
  onSwipe: (direction: 1 | -1) => void;
  onOpen: (entry: CalendarEntry) => void;
  onOpenItem: (item: CalendarItem) => void;
  onCreate: (day?: DayKey, time?: string) => void;
}) {
  const moves = useCalendarMoves(timeZone);
  const visible = useMemo(() => items.filter((i) => matchesFilters(i, filters)), [items, filters]);
  const { from, to } = periodRange(view, anchor);
  const entries = useMemo(
    () => entriesBetween(visible, from, to, timeZone),
    [visible, from, to, timeZone],
  );
  const byDay = useMemo(() => groupByDay(entries), [entries]);
  const overload = useMemo(
    () => overloadedDays(entries, prefs.maxPostsPerDay),
    [entries, prefs.maxPostsPerDay],
  );
  const touch = useRef<{ x: number; y: number } | null>(null);

  // Balayage horizontal sur mobile (sauf en Semaine, qui défile d'un jour à l'autre).
  const onTouchStart = (e: TouchEvent) => {
    touch.current = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start || view === "week") return;
    const dx = e.changedTouches[0]!.clientX - start.x;
    const dy = e.changedTouches[0]!.clientY - start.y;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 40) onSwipe(dx < 0 ? 1 : -1);
  };

  return (
    <DndContext
      sensors={moves.sensors}
      collisionDetection={collision}
      onDragEnd={moves.onDragEnd}
      accessibility={DND_ACCESSIBILITY}
    >
      <p id="calendar-move-help" className="sr-only">
        Alt et flèches pour déplacer l&apos;élément.
      </p>
      <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {view === "month" ? (
          <MonthView
            anchor={anchor}
            today={today}
            byDay={byDay}
            overload={overload}
            selected={selectedDay}
            onSelect={onSelectDay}
            onCreate={(day) => onCreate(day)}
            onOpen={onOpen}
            onKeyMove={moves.onKeyMove}
          />
        ) : view === "agenda" ? (
          <AgendaView
            groups={agendaGroups(entries, today)}
            toPlan={toPlan(visible)}
            onOpen={onOpen}
            onOpenItem={onOpenItem}
            onKeyMove={moves.onKeyMove}
            onCreate={onCreate}
          />
        ) : (
          <TimeGridView
            days={view === "day" ? [anchor] : weekDays(anchor)}
            today={today}
            byDay={byDay}
            startHour={prefs.dayStartHour}
            endHour={prefs.dayEndHour}
            timeZone={timeZone}
            now={now}
            onCreate={onCreate}
            onOpen={onOpen}
            onKeyMove={moves.onKeyMove}
          />
        )}
      </div>
      {moves.pending ? (
        <ScopeSheet
          open
          title={`Déplacer « ${moves.pending.entry.item.title} »`}
          onChoose={moves.confirm}
          onClose={moves.cancel}
        />
      ) : null}
      {/* Surcharge annoncée aussi en texte pour la vue courante. */}
      {overload.size ? (
        <p className="sr-only" role="status">
          {overload.size} jour{overload.size > 1 ? "s" : ""} en surcharge sur cette période.
        </p>
      ) : null}
    </DndContext>
  );
}
