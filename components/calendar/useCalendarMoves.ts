"use client";

import { MouseSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { useState } from "react";
import { useRepository } from "@/hooks/useRepository";
import { applyEdit, restoreSnapshot } from "@/lib/calendar/actions";
import { editItem, type EditScope } from "@/lib/calendar/edit";
import { isReadOnly } from "@/lib/calendar/items";
import { whenLabel } from "@/lib/calendar/labels";
import {
  shiftWallClock,
  toUtcIso,
  todayKey,
  zonedParts,
  addDays,
  timeFromMinutes,
  type DayKey,
} from "@/lib/calendar/time";
import type { CalendarEntry } from "@/lib/calendar/views";
import { toast } from "@/stores/toast.store";
import { parseDropId } from "./Droppable";
import type { KeyMove } from "./EntryButton";

export interface MoveTarget {
  day: DayKey;
  /** « HH:mm » ; absent : journée entière. */
  time?: string;
}

export interface PendingMove {
  entry: CalendarEntry;
  target: MoveTarget;
  /** Rendre le focus à l'élément après un déplacement au clavier. */
  keyboard: boolean;
}

/**
 * Après un déplacement, le focus suit l'élément dans sa nouvelle case : on attend que la
 * case du jour visé l'affiche (la base se met à jour de façon asynchrone).
 */
function focusEntry(itemId: string, day: DayKey, tries = 60) {
  const node = [
    ...document.querySelectorAll<HTMLElement>(
      `[data-entry-key="${itemId}"], [data-entry-key^="${itemId}@"]`,
    ),
  ].find((n) => n.dataset.entryDay === day);
  if (node) node.focus();
  else if (tries > 0) requestAnimationFrame(() => focusEntry(itemId, day, tries - 1));
}

/**
 * Déplacer un élément (section 7.2) : glisser-déposer à la souris ou au doigt, `Alt` +
 * flèches au clavier. Une occurrence de série demande « Cette occurrence / Toutes les
 * suivantes ». Bannière « Déplacé au jeudi 18 h. Annuler ».
 */
export function useCalendarMoves(timeZone: string) {
  const repository = useRepository();
  const [pending, setPending] = useState<PendingMove | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Au doigt : appui maintenu, pour laisser défiler la page.
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );

  const perform = async (move: PendingMove, scope: EditScope) => {
    if (!repository) return;
    const { entry, target } = move;
    const now = new Date();
    const scheduledAt = target.time ? toUtcIso(target.day, target.time, timeZone) : target.day;
    const result = editItem(
      entry.item,
      { scheduledAt, allDay: !target.time },
      {
        scope,
        occurrence: entry.occurrence,
        occurrenceIso: entry.iso ?? entry.occurrence,
        now,
        timeZone,
        makeId: () => crypto.randomUUID(),
      },
    );
    const snapshot = await applyEdit(repository, result, { now, timeZone });
    const movedId = result.created[0]?.id ?? entry.item.id;
    if (move.keyboard) focusEntry(movedId, target.day);
    toast(
      `Déplacé ${target.time ? "au" : "le"} ${whenLabel(target.day, target.time, todayKey(now, timeZone))}.`,
      "neutral",
      {
        label: "Annuler",
        onClick: () => {
          void restoreSnapshot(repository, snapshot).then(() =>
            toast("Déplacement annulé.", "neutral"),
          );
        },
      },
    );
  };

  const request = (move: PendingMove) => {
    const { entry, target } = move;
    if (isReadOnly(entry.item)) return;
    if (entry.day === target.day && entry.time === target.time) return;
    if (entry.item.rrule && entry.occurrence) setPending(move);
    else void perform(move, "all");
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const entry = active.data.current?.entry as CalendarEntry | undefined;
    const target = over ? parseDropId(String(over.id)) : undefined;
    if (!entry || !target) return;
    const minutes = entry.time ? entry.time.slice(3) : "00";
    const time =
      target.hour !== undefined ? `${String(target.hour).padStart(2, "0")}:${minutes}` : entry.time; // Un jour : l'heure est gardée.
    request({ entry, target: { day: target.day, time }, keyboard: false });
  };

  const onKeyMove = (entry: CalendarEntry, { days, minutes }: KeyMove) => {
    if (entry.iso && entry.time) {
      const moved = zonedParts(shiftWallClock(entry.iso, { days, minutes }, timeZone), timeZone);
      request({ entry, target: { day: moved.day, time: moved.time }, keyboard: true });
    } else if (days) {
      request({ entry, target: { day: addDays(entry.day, days) }, keyboard: true });
    } else {
      // Journée entière : flèche haut ou bas, l'élément prend une heure (9 h).
      request({ entry, target: { day: entry.day, time: timeFromMinutes(9 * 60) }, keyboard: true });
    }
  };

  return {
    sensors,
    onDragEnd,
    onKeyMove,
    pending,
    cancel: () => setPending(null),
    confirm: (scope: EditScope) => {
      if (pending) void perform(pending, scope);
      setPending(null);
    },
  };
}
