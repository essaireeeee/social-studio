"use client";

import { useId } from "react";
import { Chip } from "@/components/ui/chip";
import { DateField } from "@/components/ui/date-field";
import { Picker, TimeField } from "@/components/ui/picker";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import type { ItemFormValues } from "@/lib/calendar/form";
import { FORMAT_LABELS, PLATFORM_LABELS } from "@/lib/calendar/items";
import { PlatformSchema } from "@/types/domain";
import { ContentFormatSchema } from "@/types/v2";

interface FieldsProps {
  values: ItemFormValues;
  set: (patch: Partial<ItemFormValues>) => void;
}

/** Date, heure et journée entière ; rien pour un élément « À confirmer ». */
export function ScheduleFields({
  values,
  errors,
  set,
}: FieldsProps & { errors: Record<string, string> }) {
  const dayId = useId();
  return values.status !== "to_confirm" ? (
    <div className="flex flex-wrap items-end gap-3">
      {/* Libellé à part : le bouton du calendrier ne doit pas entrer dans le nom du champ. */}
      <div className="flex flex-col gap-1 text-footnote text-muted-foreground">
        <label htmlFor={dayId}>Date</label>
        <DateField
          id={dayId}
          value={values.day}
          onChange={(e) => set({ day: e.target.value })}
          aria-invalid={Boolean(errors.day)}
        />
      </div>
      {values.allDay ? null : (
        <label className="flex flex-col gap-1 text-footnote text-muted-foreground">
          Heure
          <TimeField
            value={values.time}
            onChange={(e) => set({ time: e.target.value })}
            aria-invalid={Boolean(errors.time)}
          />
        </label>
      )}
      <label className="flex min-h-11 items-center gap-2 text-subheadline">
        <Switch
          checked={values.allDay}
          onCheckedChange={(allDay) => set({ allDay })}
          aria-label="Journée entière"
        />
        Journée entière
      </label>
    </div>
  ) : (
    <p className="text-footnote text-muted-foreground">
      Sans date tant que l&apos;information manque : l&apos;élément reste dans « À planifier ».
    </p>
  );
}

/** Plateformes, format et mode d'un post. */
export function PostFields({ values, set }: FieldsProps) {
  return (
    <>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-footnote text-muted-foreground">Plateformes</legend>
        <div className="flex flex-wrap gap-1.5">
          {PlatformSchema.options.map((p) => (
            <Chip
              key={p}
              selected={values.platforms.includes(p)}
              onClick={() =>
                set({
                  platforms: values.platforms.includes(p)
                    ? values.platforms.filter((x) => x !== p)
                    : [...values.platforms, p],
                })
              }
            >
              {PLATFORM_LABELS[p]}
            </Chip>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <label className="flex items-center gap-2 text-body">
          Format
          <Picker
            value={values.format}
            onChange={(e) => set({ format: e.target.value as ItemFormValues["format"] })}
            className="w-36"
          >
            <option value="">—</option>
            {ContentFormatSchema.options.map((f) => (
              <option key={f} value={f}>
                {FORMAT_LABELS[f]}
              </option>
            ))}
          </Picker>
        </label>
        <Segmented
          label="Mode"
          value={values.mode || "none"}
          options={[
            { value: "live", label: "LIVE" },
            { value: "daily", label: "DAILY" },
            { value: "none", label: "—" },
          ]}
          onChange={(m) => set({ mode: m === "none" ? "" : m })}
        />
      </div>
    </>
  );
}
