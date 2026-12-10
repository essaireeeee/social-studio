"use client";

import { BellRing, CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRepository } from "@/hooks/useRepository";
import { dismiss, isPending, snooze } from "@/lib/calendar/reminders";
import { reminderText } from "@/lib/calendar/scheduler";
import { todayKey } from "@/lib/calendar/time";
import type { CalendarItem, Reminder } from "@/types/v2";

/**
 * Rappels affichés et pas encore vus, posts passés sans publication (sections 7.4 et 7.5).
 * Actions rapides : Vu, Plus tard ; Publié, Reprogrammer, Annuler.
 */
export function RemindersInbox({
  items,
  reminders,
  timeZone,
  now,
  onPublish,
  onReschedule,
}: {
  items: readonly CalendarItem[];
  reminders: readonly Reminder[];
  timeZone: string;
  now: Date;
  onPublish: (item: CalendarItem) => void;
  onReschedule: (item: CalendarItem) => void;
}) {
  const repository = useRepository();
  const byId = new Map(items.map((i) => [i.id, i]));
  const pending = reminders.filter(isPending).filter((r) => byId.has(r.calendarItemId));
  const missed = items.filter((i) => i.status === "missed");
  if (!pending.length && !missed.length) return null;
  const today = todayKey(now, timeZone);

  const seen = (r: Reminder) =>
    void repository?.reminders.put(dismiss(r, byId.get(r.calendarItemId), new Date(), timeZone));
  const later = (r: Reminder) => void repository?.reminders.put(snooze(r, new Date(), 10));
  const cancel = (item: CalendarItem) =>
    void repository?.calendarItems.put({
      ...item,
      status: "cancelled",
      updatedAt: new Date().toISOString(),
    });

  return (
    <div className="flex flex-col gap-3">
      {pending.length ? (
        <section
          aria-label="Rappels"
          className="flex flex-col gap-1 rounded-lg border border-separator bg-surface p-3"
        >
          {pending.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center gap-2"
              data-testid="pending-reminder"
            >
              <BellRing className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 flex-1 text-subheadline">
                {reminderText({ reminder: r, item: byId.get(r.calendarItemId)! }, today, timeZone)}
              </span>
              <Button size="sm" variant="secondary" onClick={() => later(r)}>
                Dans 10 min
              </Button>
              <Button size="sm" variant="secondary" onClick={() => seen(r)}>
                Vu
              </Button>
            </div>
          ))}
        </section>
      ) : null}
      {missed.length ? (
        <section
          aria-label="Posts non publiés"
          className="flex flex-col gap-2 rounded-lg border border-separator bg-surface p-3"
        >
          <p className="flex items-center gap-2 text-subheadline text-danger">
            <CircleAlert className="size-4" aria-hidden="true" />
            {missed.length === 1
              ? "1 post prévu n'a pas été marqué comme publié"
              : `${missed.length} posts prévus n'ont pas été marqués comme publiés`}
          </p>
          {missed.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center gap-2"
              data-testid="missed-item"
            >
              <span className="min-w-0 flex-1 truncate text-subheadline">{item.title}</span>
              <Button size="sm" variant="secondary" onClick={() => onPublish(item)}>
                Publié
              </Button>
              <Button size="sm" variant="secondary" onClick={() => onReschedule(item)}>
                Reprogrammer
              </Button>
              <Button size="sm" variant="secondary" onClick={() => cancel(item)}>
                Annuler
              </Button>
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}
