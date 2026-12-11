"use client";

import { useDraggable } from "@dnd-kit/core";
import { Repeat } from "lucide-react";
import type { CSSProperties, KeyboardEvent } from "react";
import { isReadOnly, itemTone, STATUS_LABELS } from "@/lib/calendar/items";
import { hourLabel } from "@/lib/calendar/labels";
import type { CalendarEntry } from "@/lib/calendar/views";
import { cn } from "@/lib/utils";
import { TONE_BLOCK, TONE_DOT } from "./tones";

/** Déplacement au clavier (section 7.2) : `Alt` + flèches. */
export interface KeyMove {
  days: number;
  minutes: number;
}

interface EntryButtonProps {
  entry: CalendarEntry;
  variant: "chip" | "block" | "row";
  onOpen: (entry: CalendarEntry) => void;
  /** Flèche haut / bas : une heure (vues horaires) ou une semaine (Mois). */
  verticalStep: "hour" | "week" | "day";
  onKeyMove?: (entry: CalendarEntry, move: KeyMove) => void;
  style?: CSSProperties;
  className?: string;
}

const crossed = new Set(["published", "cancelled"]);

/** Élément du calendrier : bouton qui ouvre la fiche, déplaçable à la souris, au doigt et au clavier. */
export function EntryButton({
  entry,
  variant,
  onOpen,
  verticalStep,
  onKeyMove,
  style,
  className,
}: EntryButtonProps) {
  const { item } = entry;
  const readOnly = isReadOnly(item);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: entry.key,
    data: { entry },
    disabled: readOnly,
  });
  const tone = itemTone(item);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!event.altKey || readOnly || !onKeyMove) return;
    const vertical =
      verticalStep === "hour" ? { minutes: 60 } : { days: verticalStep === "week" ? 7 : 1 };
    const moves: Record<string, KeyMove> = {
      ArrowLeft: { days: -1, minutes: 0 },
      ArrowRight: { days: 1, minutes: 0 },
      ArrowUp: { days: -(vertical.days ?? 0), minutes: -(vertical.minutes ?? 0) },
      ArrowDown: { days: vertical.days ?? 0, minutes: vertical.minutes ?? 0 },
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    onKeyMove(entry, move);
  };

  const time = entry.time ? hourLabel(entry.time) : "Journée";
  const status = item.status === "missed" ? " · Non publié" : "";
  // Le nom reprend le texte visible dans son ordre (heure affichée, puis titre), puis les détails.
  const shownTime =
    variant === "row" ? time : variant === "block" && entry.time ? hourLabel(entry.time) : null;
  const label = `${shownTime ? `${shownTime}, ${item.title}` : `${item.title}, ${time}`}${item.rrule ? ", récurrent" : ""}, ${STATUS_LABELS[item.status]}`;
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...attributes}
      {...listeners}
      // Le rôle « bouton » de dnd-kit est gardé ; la description dit comment déplacer.
      aria-roledescription={readOnly ? undefined : "élément déplaçable"}
      aria-describedby={readOnly ? undefined : "calendar-move-help"}
      aria-label={label}
      data-entry-key={entry.key}
      data-entry-day={entry.day}
      data-testid="calendar-entry"
      onClick={() => onOpen(entry)}
      onKeyDown={onKeyDown}
      style={{
        ...style,
        ...(transform
          ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 30 }
          : {}),
      }}
      className={cn(
        "flex min-w-0 cursor-pointer touch-manipulation items-center gap-1.5 text-left outline-offset-1 accent-transition",
        variant === "chip" && "h-5 w-full rounded px-1 text-[11px] leading-5 hover:bg-fill",
        variant === "row" && "min-h-11 w-full gap-3 rounded-lg px-3 py-2 hover:bg-fill/60",
        variant === "block" &&
          cn(
            "absolute overflow-hidden rounded-md px-1.5 py-0.5 text-[11px] leading-tight",
            TONE_BLOCK[tone],
          ),
        isDragging && "opacity-70 shadow-float",
        crossed.has(item.status) && "opacity-60",
        className,
      )}
    >
      {variant !== "block" ? (
        <span
          aria-hidden="true"
          className={cn(
            "shrink-0 rounded-full",
            variant === "row" ? "size-2.5" : "size-1.5",
            TONE_DOT[tone],
          )}
        />
      ) : null}
      {variant === "row" ? (
        <span className="w-14 shrink-0 text-subheadline text-muted-foreground tabular-nums">
          {time}
        </span>
      ) : null}
      {/* Espace réel entre l'heure et le titre : le texte lu reste « Journée HEXAGONE MMA 14 ». */}
      {variant === "row" ? " " : null}
      <span
        className={cn(
          "min-w-0 flex-1 truncate",
          variant === "row" ? "text-body" : "font-medium",
          crossed.has(item.status) && "line-through",
        )}
      >
        {variant === "block" && entry.time ? (
          <span className="font-semibold tabular-nums">{hourLabel(entry.time)} </span>
        ) : null}
        {item.title}
        {variant === "row" && status ? <span className="text-danger">{status}</span> : null}
      </span>
      {item.rrule && variant !== "chip" ? (
        <Repeat aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
      ) : null}
    </button>
  );
}
