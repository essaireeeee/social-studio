"use client";

import { DashboardBlock } from "@/components/dashboard/DashboardBlock";
import { useCalendarData } from "@/hooks/useCalendarData";
import { useNow } from "@/hooks/useNow";
import { itemTone, STATUS_LABELS } from "@/lib/calendar/items";
import { hourLabel, relativeDay } from "@/lib/calendar/labels";
import { isPending } from "@/lib/calendar/reminders";
import { addDays, todayKey } from "@/lib/calendar/time";
import { entriesBetween, type CalendarEntry } from "@/lib/calendar/views";
import { cn } from "@/lib/utils";
import { TONE_DOT } from "./tones";

function EntryLine({
  entry,
  today,
  withDay,
}: {
  entry: CalendarEntry;
  today: string;
  withDay?: boolean;
}) {
  return (
    <li className="flex min-w-0 items-center gap-2 text-13">
      <span
        aria-hidden="true"
        className={cn("size-2 shrink-0 rounded-full", TONE_DOT[itemTone(entry.item)])}
      />
      <span className="shrink-0 text-muted-foreground tabular-nums">
        {withDay ? `${relativeDay(entry.day, today)} · ` : ""}
        {entry.time ? hourLabel(entry.time) : "Journée"}
      </span>
      <span className="min-w-0 truncate">{entry.item.title}</span>
      {entry.item.status === "published" ? (
        <span className="ml-auto shrink-0 text-xs text-success">{STATUS_LABELS.published}</span>
      ) : null}
    </li>
  );
}

/** Accueil (section 7.6) : « Aujourd'hui » (posts, rappels, retards) et « Cette semaine ». */
export function TodayBlocks() {
  const data = useCalendarData();
  const now = useNow(60_000);
  if (!data || !now) return null;
  const today = todayKey(now, data.timeZone);
  const todays = entriesBetween(data.items, today, today, data.timeZone);
  const week = entriesBetween(data.items, addDays(today, 1), addDays(today, 7), data.timeZone);
  const reminders = data.reminders.filter(isPending).length;
  const late = data.stored.filter((i) => i.status === "missed").length;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <DashboardBlock title="Aujourd'hui" href="/calendar" linkLabel="Calendrier">
        {todays.length === 0 && !reminders && !late ? (
          <p className="text-13 text-muted-foreground">Rien de prévu aujourd&apos;hui.</p>
        ) : (
          <>
            <ul className="flex flex-col gap-1.5" data-testid="today-entries">
              {todays.slice(0, 5).map((entry) => (
                <EntryLine key={entry.key} entry={entry} today={today} />
              ))}
            </ul>
            {reminders || late ? (
              <p className="text-13">
                {reminders ? `${reminders} rappel${reminders > 1 ? "s" : ""} à voir` : ""}
                {reminders && late ? " · " : ""}
                {late ? (
                  <span className="text-danger">
                    {late} post{late > 1 ? "s" : ""} en retard
                  </span>
                ) : null}
              </p>
            ) : null}
          </>
        )}
      </DashboardBlock>
      <DashboardBlock title="Cette semaine" href="/calendar" linkLabel="Agenda">
        {week.length === 0 ? (
          <p className="text-13 text-muted-foreground">
            Rien de planifié pour les 7 prochains jours.
          </p>
        ) : (
          <>
            <ul className="flex flex-col gap-1.5">
              {week.slice(0, 5).map((entry) => (
                <EntryLine key={entry.key} entry={entry} today={today} withDay />
              ))}
            </ul>
            {week.length > 5 ? (
              <p className="text-xs text-muted-foreground">Et {week.length - 5} de plus.</p>
            ) : null}
          </>
        )}
      </DashboardBlock>
    </div>
  );
}
