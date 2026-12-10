"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useRepository } from "@/hooks/useRepository";
import { applyEdit, markItemPublished } from "@/lib/calendar/actions";
import { editItem } from "@/lib/calendar/edit";
import { FORMAT_LABELS, isReadOnly, PLATFORM_LABELS, TYPE_LABELS } from "@/lib/calendar/items";
import { hourLabel, relativeDay } from "@/lib/calendar/labels";
import { describeRecurrence } from "@/lib/calendar/recurrence";
import { reminderLabel } from "@/lib/calendar/reminders";
import { todayKey, toUtcIso } from "@/lib/calendar/time";
import type { CalendarEntry } from "@/lib/calendar/views";
import type { Settings } from "@/types/domain";
import type { CalendarItemStatus, Reminder } from "@/types/v2";
import { toast } from "@/stores/toast.store";
import { ItemSheetActions } from "./ItemSheetActions";
import { PublishItemDialog } from "./PublishItemDialog";
import { ItemTextPreview } from "./ItemTextPreview";
import { StatusSteps } from "./StatusSteps";

/** Fiche d'un élément (section 7.4), en feuille sur mobile. */
export function ItemSheet({
  entry,
  reminders,
  settings,
  timeZone,
  now,
  onEdit,
  onClose,
}: {
  entry: CalendarEntry;
  reminders: readonly Reminder[];
  settings: Settings;
  timeZone: string;
  now: Date;
  onEdit: (entry: CalendarEntry) => void;
  onClose: () => void;
}) {
  const repository = useRepository();
  const { item } = entry;
  const today = todayKey(now, timeZone);
  const when = item.scheduledAt
    ? `${relativeDay(entry.day, today)}${entry.time ? `, ${hourLabel(entry.time)}` : ", journée entière"}`
    : "À planifier : pas encore de date";
  const own = reminders.filter((r) => r.calendarItemId === item.id);
  const at = entry.iso ?? (item.scheduledAt ? toUtcIso(entry.day, "09:00", timeZone) : undefined);

  const [publishing, setPublishing] = useState(false);
  const options = () => ({ now: new Date(), timeZone, makeId: () => crypto.randomUUID() });

  /** Publication déclarée par le CM ; une occurrence publiée sort de sa série. */
  const publish = async (input: { publishedAt: string; url?: string }) => {
    if (!repository) return;
    let target = item;
    if (item.rrule && entry.occurrence) {
      const result = editItem(
        item,
        {},
        {
          ...options(),
          scope: "this",
          occurrence: entry.occurrence,
          occurrenceIso: entry.iso ?? entry.occurrence,
        },
      );
      await applyEdit(repository, result, options());
      target = result.created[0]!;
    }
    const outcome = await markItemPublished(repository, target, input, new Date());
    toast(
      outcome.note
        ? `Marqué publié. ${outcome.note}`
        : "Marqué publié et ajouté à la bibliothèque.",
      "success",
    );
    onClose();
  };

  const setStatus = async (status: CalendarItemStatus) => {
    if (!repository) return;
    await applyEdit(
      repository,
      editItem(item, { status }, { ...options(), scope: "all" }),
      options(),
    );
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogTitle>{item.title}</DialogTitle>
        <DialogDescription className="text-body text-foreground">{when}</DialogDescription>
        <div className="flex flex-wrap gap-1.5">
          <Badge>{TYPE_LABELS[item.type]}</Badge>
          {item.mode ? (
            <Badge variant={item.mode}>
              {item.mode === "live" ? "LIVE SHOW" : "DAILY & MEDIA"}
            </Badge>
          ) : null}
          {item.format ? <Badge>{FORMAT_LABELS[item.format]}</Badge> : null}
          {item.platforms.map((p) => (
            <Badge key={p}>{PLATFORM_LABELS[p]}</Badge>
          ))}
        </div>
        {isReadOnly(item) ? (
          <div className="flex flex-col gap-2 text-subheadline">
            {item.notes ? <p>{item.notes}</p> : null}
            <p className="text-muted-foreground">Issu de la fiche événement, en lecture seule.</p>
            <Link href="/events" className="text-label underline underline-offset-2">
              Ouvrir les événements
            </Link>
          </div>
        ) : (
          <>
            {item.type !== "reminder" ? (
              <StatusSteps
                value={item.status}
                onChange={(status) =>
                  status === "published" ? setPublishing(true) : void setStatus(status)
                }
              />
            ) : null}
            <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1.5 text-subheadline">
              {item.rrule ? (
                <>
                  <dt className="text-muted-foreground">Répétition</dt>
                  <dd>{describeRecurrence(item.rrule)}</dd>
                </>
              ) : null}
              <dt className="text-muted-foreground">Rappels</dt>
              <dd>
                {own.length && at
                  ? own.map((r) => reminderLabel(r.offsetMinutes, at, timeZone)).join(", ")
                  : "Aucun"}
              </dd>
              {item.publishedAt ? (
                <>
                  <dt className="text-muted-foreground">Publié</dt>
                  <dd>
                    {item.publishedUrl ? (
                      <a
                        href={item.publishedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-label underline underline-offset-2"
                      >
                        Voir la publication
                      </a>
                    ) : (
                      "Oui"
                    )}
                  </dd>
                </>
              ) : null}
              {item.notes ? (
                <>
                  <dt className="text-muted-foreground">Notes</dt>
                  <dd className="whitespace-pre-wrap">{item.notes}</dd>
                </>
              ) : null}
            </dl>
            {item.type !== "reminder" ? <ItemTextPreview item={item} settings={settings} /> : null}
            <ItemSheetActions
              entry={entry}
              reminders={reminders}
              settings={settings}
              timeZone={timeZone}
              onEdit={() => onEdit(entry)}
              onPublish={() => setPublishing(true)}
              onClose={onClose}
            />
          </>
        )}
        {publishing ? (
          <PublishItemDialog
            timeZone={timeZone}
            onConfirm={publish}
            onClose={() => setPublishing(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
