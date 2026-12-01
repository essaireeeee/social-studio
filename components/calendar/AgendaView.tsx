"use client";

import { CalendarDays } from "lucide-react";
import { STATUS_LABELS } from "@/lib/calendar/items";
import type { DayKey } from "@/lib/calendar/time";
import type { AgendaGroup, CalendarEntry } from "@/lib/calendar/views";
import type { CalendarItem } from "@/types/v2";
import { EmptyState } from "@/components/ui/empty-state";
import { Droppable } from "./Droppable";
import { EntryButton, type KeyMove } from "./EntryButton";

interface AgendaViewProps {
  groups: AgendaGroup[];
  toPlan: CalendarItem[];
  onOpen: (entry: CalendarEntry) => void;
  onOpenItem: (item: CalendarItem) => void;
  onKeyMove: (entry: CalendarEntry, move: KeyMove) => void;
  onCreate: (day?: DayKey) => void;
}

/**
 * Vue Agenda (section 7.2) : liste groupée par jour (« Aujourd'hui », « Demain »,
 * « Samedi 12 décembre »), précédée de « À planifier » (éléments sans date).
 */
export function AgendaView({
  groups,
  toPlan,
  onOpen,
  onOpenItem,
  onKeyMove,
  onCreate,
}: AgendaViewProps) {
  return (
    <div className="flex flex-col gap-5">
      {toPlan.length ? (
        <section aria-labelledby="a-planifier" className="flex flex-col gap-1.5">
          <h2
            id="a-planifier"
            className="px-4 text-footnote tracking-wide text-muted-foreground uppercase"
          >
            À planifier · {toPlan.length}
          </h2>
          <ul className="flex flex-col rounded-xl bg-surface p-1 squircle">
            {toPlan.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onOpenItem(item)}
                  className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-fill/60"
                  data-testid="to-plan-item"
                >
                  <span className="shrink-0 rounded-full bg-fill px-2 py-0.5 text-footnote whitespace-nowrap text-muted-foreground">
                    {STATUS_LABELS[item.status]}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-body">{item.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {groups.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Rien de prévu sur cette période"
          description="Planifiez un wording depuis le Studio, ou ajoutez une idée ou un rappel."
          action={
            <button
              type="button"
              onClick={() => onCreate()}
              className="cursor-pointer text-body text-accent-text"
            >
              Ajouter un élément
            </button>
          }
        />
      ) : (
        groups.map((group) => (
          <section
            key={group.day}
            aria-labelledby={`jour-${group.day}`}
            className="flex flex-col gap-1.5"
          >
            <h2
              id={`jour-${group.day}`}
              className="sticky top-[calc(2.75rem+env(safe-area-inset-top))] z-10 px-4 text-footnote tracking-wide text-muted-foreground uppercase lg:top-[52px]"
            >
              {group.label}
            </h2>
            <Droppable
              id={`day:${group.day}`}
              className="flex flex-col rounded-xl bg-surface p-1 squircle"
            >
              {group.entries.map((entry) => (
                <EntryButton
                  key={entry.key}
                  entry={entry}
                  variant="row"
                  verticalStep="day"
                  onOpen={onOpen}
                  onKeyMove={onKeyMove}
                />
              ))}
            </Droppable>
          </section>
        ))
      )}
    </div>
  );
}
