"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { SheetActions } from "@/components/ui/sheet-actions";
import { Chip } from "@/components/ui/chip";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DateField } from "@/components/ui/date-field";
import { Input } from "@/components/ui/input";
import { Picker, TimeField } from "@/components/ui/picker";
import { Textarea } from "@/components/ui/textarea";
import { useRepository } from "@/hooks/useRepository";
import { saveItem } from "@/lib/calendar/actions";
import { FORMAT_LABELS, PLATFORM_LABELS, planFromGeneration, titleFor } from "@/lib/calendar/items";
import { whenLabel } from "@/lib/calendar/labels";
import { presetOffset } from "@/lib/calendar/reminders";
import { addDays, isDayKey, isTime, todayKey, toUtcIso } from "@/lib/calendar/time";
import { PlatformSchema, type Generation, type Platform } from "@/types/domain";
import { ContentFormatSchema, type ContentFormat } from "@/types/v2";
import { toast } from "@/stores/toast.store";
import { RemindersField } from "./RemindersField";

/**
 * « Planifier » depuis le Studio (section 7.3) : date, heure, plateformes, format, rappels,
 * notes. Le texte est copié dans l'élément et la génération y est liée.
 */
export function PlanSheet({
  generation,
  text,
  timeZone,
  onClose,
}: {
  generation: Generation;
  text: string;
  timeZone: string;
  onClose: () => void;
}) {
  const repository = useRepository();
  const router = useRouter();
  const [day, setDay] = useState(() => addDays(todayKey(new Date(), timeZone), 1));
  const [time, setTime] = useState("18:00");
  const [title, setTitle] = useState(() => titleFor(generation));
  const [platforms, setPlatforms] = useState<Platform[]>([generation.brief.platform]);
  const [format, setFormat] = useState<ContentFormat | "">("");
  const [reminders, setReminders] = useState<string[]>(["-60"]);
  const [custom, setCustom] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string>();
  const dateId = useId();
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!repository) return;
    if (!title.trim()) return setError("Titre requis.");
    if (!isDayKey(day) || !isTime(time)) return setError("Date et heure requises.");
    if (custom && !(Number(custom) >= 0 && Number(custom) <= 43_200))
      return setError("Rappel personnalisé : entre 0 et 43 200 minutes.");
    setBusy(true);
    try {
      const now = new Date();
      const item = planFromGeneration(
        generation,
        { schedule: { day, time }, platforms, format: format || undefined, notes, text, title },
        now,
        timeZone,
        crypto.randomUUID(),
      );
      const at = toUtcIso(day, time, timeZone);
      const offsets = reminders.map((id) => presetOffset(id, at, timeZone));
      if (custom) offsets.push(-Number(custom));
      await saveItem(repository, item, { offsets, now, timeZone });
      toast(`Planifié : ${whenLabel(day, time, todayKey(now, timeZone))}.`, "success", {
        label: "Voir le calendrier",
        onClick: () => router.push("/calendar"),
      });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogTitle>Planifier</DialogTitle>
        <DialogDescription>
          Le texte est copié dans le calendrier. L&apos;application rappelle ; vous publiez
          vous-même.
        </DialogDescription>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <label className="flex flex-col gap-1 text-footnote text-muted-foreground">
            Titre
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-3">
            <div className="flex flex-col gap-1 text-footnote text-muted-foreground">
              <label htmlFor={dateId}>Date</label>
              <DateField id={dateId} value={day} onChange={(e) => setDay(e.target.value)} />
            </div>
            <label className="flex flex-col gap-1 text-footnote text-muted-foreground">
              Heure
              <TimeField value={time} onChange={(e) => setTime(e.target.value)} />
            </label>
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-footnote text-muted-foreground">Plateformes</legend>
            <div className="flex flex-wrap gap-1.5">
              {PlatformSchema.options.map((p) => (
                <Chip
                  key={p}
                  selected={platforms.includes(p)}
                  onClick={() =>
                    setPlatforms(
                      platforms.includes(p) ? platforms.filter((x) => x !== p) : [...platforms, p],
                    )
                  }
                >
                  {PLATFORM_LABELS[p]}
                </Chip>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center justify-between gap-3 text-body">
            Format
            <Picker
              value={format}
              onChange={(e) => setFormat(e.target.value as ContentFormat | "")}
              className="w-40"
            >
              <option value="">—</option>
              {ContentFormatSchema.options.map((f) => (
                <option key={f} value={f}>
                  {FORMAT_LABELS[f]}
                </option>
              ))}
            </Picker>
          </label>
          <RemindersField
            selected={reminders}
            custom={custom}
            onChange={setReminders}
            onCustom={setCustom}
          />
          <label className="flex flex-col gap-1 text-footnote text-muted-foreground">
            Notes
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
          {error ? (
            <p role="alert" className="text-footnote text-danger">
              {error}
            </p>
          ) : null}
          <SheetActions>
            <Button type="button" variant="secondary" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" loading={busy}>
              Planifier
            </Button>
          </SheetActions>
        </form>
      </DialogContent>
    </Dialog>
  );
}
