"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SheetActions } from "@/components/ui/sheet-actions";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Picker } from "@/components/ui/picker";
import { Segmented } from "@/components/ui/segmented";
import { Textarea } from "@/components/ui/textarea";
import { useRepository } from "@/hooks/useRepository";
import { applyEdit, saveItem } from "@/lib/calendar/actions";
import { editItem, type EditScope } from "@/lib/calendar/edit";
import {
  itemForm,
  itemFormErrors,
  itemFromForm,
  reminderOffsets,
  type ItemFormValues,
} from "@/lib/calendar/form";
import { STATUS_LABELS } from "@/lib/calendar/items";
import { whenLabel } from "@/lib/calendar/labels";
import { todayKey, weekdayIndex, type DayKey } from "@/lib/calendar/time";
import type { Mode } from "@/types/domain";
import type { CalendarItem, Reminder } from "@/types/v2";
import { toast } from "@/stores/toast.store";
import { RecurrenceField } from "./RecurrenceField";
import { RemindersField } from "./RemindersField";
import { PostFields, ScheduleFields } from "./ItemFormFields";

export interface FormRequest {
  /** Élément modifié ; absent : création. */
  item?: CalendarItem;
  /** Occurrence d'une série ouverte depuis le calendrier. */
  occurrence?: { day: DayKey; iso: string };
  day: DayKey;
  time?: string;
  kind?: "post" | "reminder";
}

const STATUSES = ["idea", "to_confirm", "draft", "ready"] as const;

/** Créer ou modifier un élément (section 7.3). */
export function ItemFormSheet({
  request,
  reminders,
  timeZone,
  mode,
  onClose,
  onSaved,
}: {
  request: FormRequest;
  reminders: readonly Reminder[];
  timeZone: string;
  mode: Mode;
  onClose: () => void;
  onSaved: (item: CalendarItem, created: boolean) => void;
}) {
  const repository = useRepository();
  const { item, occurrence } = request;
  const shown = item && occurrence ? { ...item, scheduledAt: occurrence.iso } : item;
  const [values, setValues] = useState<ItemFormValues>(() =>
    itemForm(
      shown,
      { day: request.day, time: request.time, mode, kind: request.kind },
      item ? reminders.filter((r) => r.calendarItemId === item.id) : [],
      timeZone,
    ),
  );
  const [scope, setScope] = useState<EditScope>("this");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<ItemFormValues>) => setValues((v) => ({ ...v, ...patch }));
  const series = Boolean(item?.rrule && occurrence);

  const save = async () => {
    const found = itemFormErrors(values);
    setErrors(found);
    if (Object.keys(found).length || !repository) return;
    setBusy(true);
    try {
      const now = new Date();
      const options = { now, timeZone };
      const offsets = reminderOffsets(values, timeZone);
      const next = itemFromForm(values, item, { ...options, id: crypto.randomUUID() });
      let target = next;
      if (item) {
        const { id: _id, createdAt: _c, ...patch } = next;
        const result = editItem(item, patch, {
          scope: series ? scope : "all",
          occurrence: occurrence?.day,
          occurrenceIso: occurrence?.iso,
          ...options,
          makeId: () => crypto.randomUUID(),
        });
        await applyEdit(repository, result, options);
        target = result.created[0] ?? result.updated[0]!;
      }
      const stored = await saveItem(repository, target, { ...options, offsets });
      const when =
        values.status === "to_confirm"
          ? "à confirmer"
          : whenLabel(values.day, values.allDay ? undefined : values.time, todayKey(now, timeZone));
      toast(item ? `Élément modifié : ${when}.` : `Ajouté au calendrier : ${when}.`, "success");
      onSaved(stored, !item);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{item ? "Modifier l'élément" : "Nouvel élément"}</DialogTitle>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          {item ? null : (
            <Segmented
              label="Type"
              value={values.kind}
              options={[
                { value: "post", label: "Post" },
                { value: "reminder", label: "Rappel simple" },
              ]}
              onChange={(kind) =>
                set({
                  kind,
                  platforms:
                    kind === "reminder"
                      ? []
                      : values.platforms.length
                        ? values.platforms
                        : ["instagram"],
                  reminders: kind === "reminder" ? ["0"] : values.reminders,
                })
              }
            />
          )}
          {series ? (
            <Segmented
              label="Modifier"
              value={scope}
              options={[
                { value: "this", label: "Cette occurrence" },
                { value: "following", label: "Toutes les suivantes" },
              ]}
              onChange={setScope}
            />
          ) : null}
          <label className="flex flex-col gap-1 text-footnote text-muted-foreground">
            Titre
            <Input
              value={values.title}
              onChange={(e) => set({ title: e.target.value })}
              placeholder={values.kind === "post" ? "Présentation de…" : "Relancer la salle…"}
              aria-invalid={Boolean(errors.title)}
              autoFocus={!item}
            />
            {errors.title ? <span className="text-danger">{errors.title}</span> : null}
          </label>
          {values.kind === "post" ? (
            <label className="flex items-center justify-between gap-3 text-body">
              Statut
              <Picker
                value={values.status}
                onChange={(e) => set({ status: e.target.value as ItemFormValues["status"] })}
                className="w-44"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
                {STATUSES.includes(values.status as (typeof STATUSES)[number]) ? null : (
                  <option value={values.status}>{STATUS_LABELS[values.status]}</option>
                )}
              </Picker>
            </label>
          ) : null}
          <ScheduleFields values={values} errors={errors} set={set} />
          {values.kind === "post" ? <PostFields values={values} set={set} /> : null}
          {values.status !== "to_confirm" ? (
            <>
              <RemindersField
                selected={values.reminders}
                custom={values.customReminder}
                error={errors.customReminder}
                onChange={(reminders) => set({ reminders })}
                onCustom={(customReminder) => set({ customReminder })}
              />
              <RecurrenceField
                value={values.recurrence}
                error={errors.recurrence}
                weekday={/^\d{4}-\d{2}-\d{2}$/.test(values.day) ? weekdayIndex(values.day) : 0}
                onChange={(recurrence) => set({ recurrence })}
              />
            </>
          ) : null}
          <label className="flex flex-col gap-1 text-footnote text-muted-foreground">
            Notes
            <Textarea
              rows={2}
              value={values.notes}
              onChange={(e) => set({ notes: e.target.value })}
            />
          </label>
          <SheetActions>
            <Button type="button" variant="secondary" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" loading={busy}>
              Enregistrer
            </Button>
          </SheetActions>
        </form>
      </DialogContent>
    </Dialog>
  );
}
