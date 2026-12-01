"use client";

import { useState } from "react";
import { FormGroup } from "@/components/ui/form-group";
import { Input } from "@/components/ui/input";
import { Picker } from "@/components/ui/picker";
import { PLATFORM_LABELS } from "@/lib/calendar/items";
import { DEFAULT_PREFERRED_TIMES } from "@/lib/campaign/planner";
import { PlatformSchema, type CalendarPrefs, type Platform } from "@/types/domain";

const REMINDERS = [
  { value: "none", label: "Aucun", offsets: [] },
  { value: "0", label: "À l'heure", offsets: [0] },
  { value: "-15", label: "15 min avant", offsets: [-15] },
  { value: "-60", label: "1 h avant", offsets: [-60] },
] as const;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Plans de campagne (section 8) : heures de publication préférées, rappels par défaut. */
export function CampaignPrefsGroup({
  prefs,
  onSave,
}: {
  prefs: CalendarPrefs;
  onSave: (patch: Partial<CalendarPrefs>) => void;
}) {
  const [errors, setErrors] = useState<Partial<Record<Platform, string>>>({});
  const reminder = String(prefs.campaignReminders[0] ?? "none");

  const saveTimes = (platform: Platform, value: string) => {
    const times = value
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (times.length && (times.length > 4 || !times.every((t) => TIME.test(t)))) {
      setErrors({
        ...errors,
        [platform]: "Heures au format 18:30, séparées par des virgules (4 au plus).",
      });
      return;
    }
    setErrors({ ...errors, [platform]: undefined });
    const next = { ...prefs.preferredTimes };
    if (times.length) next[platform] = times;
    else delete next[platform];
    onSave({ preferredTimes: next });
  };

  return (
    <FormGroup
      title="Plans de campagne"
      footer={`Heures proposées aux étapes d'une campagne. Vide : ${DEFAULT_PREFERRED_TIMES.join(" et ")}. Jamais un horaire d'événement.`}
    >
      {PlatformSchema.options.map((platform) => (
        <label key={platform} className="flex flex-col gap-1 text-footnote text-muted-foreground">
          Heures préférées, {PLATFORM_LABELS[platform]}
          <Input
            defaultValue={(prefs.preferredTimes[platform] ?? []).join(", ")}
            placeholder={DEFAULT_PREFERRED_TIMES.join(", ")}
            onBlur={(e) => saveTimes(platform, e.target.value)}
            aria-invalid={Boolean(errors[platform])}
          />
          {errors[platform] ? <span className="text-danger">{errors[platform]}</span> : null}
        </label>
      ))}
      <label className="flex items-center justify-between gap-3 text-body">
        Rappel des étapes ajoutées au calendrier
        <Picker
          value={REMINDERS.some((r) => r.value === reminder) ? reminder : "-60"}
          onChange={(e) =>
            onSave({
              campaignReminders: [...REMINDERS.find((r) => r.value === e.target.value)!.offsets],
            })
          }
          className="w-44"
        >
          {REMINDERS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </Picker>
      </label>
    </FormGroup>
  );
}
