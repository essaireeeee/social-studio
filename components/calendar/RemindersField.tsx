"use client";

import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { REMINDER_PRESETS } from "@/lib/calendar/reminders";

/** Rappels (section 7.3) : À l'heure, 15 min avant, 1 h avant, La veille 18 h, Personnalisé. */
export function RemindersField({
  selected,
  custom,
  error,
  onChange,
  onCustom,
}: {
  selected: string[];
  custom: string;
  error?: string;
  onChange: (ids: string[]) => void;
  onCustom: (value: string) => void;
}) {
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-footnote text-muted-foreground">Rappels</legend>
      <div className="flex flex-wrap gap-1.5">
        {REMINDER_PRESETS.map((preset) => (
          <Chip
            key={preset.id}
            selected={selected.includes(preset.id)}
            onClick={() => toggle(preset.id)}
          >
            {preset.label}
          </Chip>
        ))}
      </div>
      <label className="flex items-center gap-2 text-subheadline text-muted-foreground">
        Personnalisé
        <Input
          inputMode="numeric"
          value={custom}
          onChange={(event) => onCustom(event.target.value.replace(/\D/g, ""))}
          placeholder="—"
          aria-label="Rappel personnalisé, en minutes avant"
          aria-invalid={Boolean(error)}
          className="w-24"
        />
        min avant
      </label>
      {error ? <p className="text-footnote text-danger">{error}</p> : null}
    </fieldset>
  );
}
