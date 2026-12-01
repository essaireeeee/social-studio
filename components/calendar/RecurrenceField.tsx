"use client";

import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { Picker } from "@/components/ui/picker";
import { WEEKDAYS } from "@/lib/calendar/labels";
import type { RecurrencePreset } from "@/lib/calendar/recurrence";

const KINDS: { value: RecurrencePreset["kind"]; label: string }[] = [
  { value: "none", label: "Jamais" },
  { value: "daily", label: "Quotidien" },
  { value: "weekly", label: "Hebdomadaire" },
  { value: "monthly", label: "Mensuel" },
  { value: "custom", label: "Personnalisé" },
];

/** Récurrence (section 7.3) : Quotidien, Hebdomadaire (jours cochés), Mensuel, Personnalisé. */
export function RecurrenceField({
  value,
  error,
  weekday,
  onChange,
}: {
  value: RecurrencePreset;
  error?: string;
  /** Jour de la semaine de la date choisie (coché par défaut en hebdomadaire). */
  weekday: number;
  onChange: (value: RecurrencePreset) => void;
}) {
  const change = (kind: RecurrencePreset["kind"]) => {
    if (kind === "weekly") onChange({ kind, days: [weekday] });
    else if (kind === "custom") onChange({ kind, rule: "FREQ=WEEKLY;INTERVAL=2" });
    else onChange({ kind } as RecurrencePreset);
  };
  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-center justify-between gap-3 text-body">
        Répéter
        <Picker
          value={value.kind}
          onChange={(e) => change(e.target.value as RecurrencePreset["kind"])}
          className="w-44"
        >
          {KINDS.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </Picker>
      </label>
      {value.kind === "weekly" ? (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Jours de la semaine">
          {WEEKDAYS.map((day, i) => (
            <Chip
              key={day}
              selected={value.days.includes(i)}
              aria-label={day}
              onClick={() =>
                onChange({
                  kind: "weekly",
                  days: value.days.includes(i)
                    ? value.days.filter((d) => d !== i)
                    : [...value.days, i],
                })
              }
            >
              {day.slice(0, 3)}.
            </Chip>
          ))}
        </div>
      ) : null}
      {value.kind === "custom" ? (
        <label className="flex flex-col gap-1 text-footnote text-muted-foreground">
          Règle RFC 5545
          <Input
            value={value.rule}
            onChange={(e) => onChange({ kind: "custom", rule: e.target.value.toUpperCase() })}
            spellCheck={false}
            aria-invalid={Boolean(error)}
          />
        </label>
      ) : null}
      {error ? <p className="text-footnote text-danger">{error}</p> : null}
    </div>
  );
}
