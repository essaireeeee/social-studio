/**
 * Formulaire d'un élément du calendrier (création et modification) : valeurs texte,
 * erreurs, conversion en `CalendarItem` et décalages de rappels. Logique pure.
 */
import type { Mode, Platform } from "@/types/domain";
import type { CalendarItem, CalendarItemStatus, ContentFormat, Reminder } from "@/types/v2";
import { newItem } from "./items";
import { presetToRule, ruleError, ruleToPreset, type RecurrencePreset } from "./recurrence";
import { EVE_AT_18, presetOffset, REMINDER_PRESETS, eveOffset } from "./reminders";
import { isDayKey, isTime, toUtcIso, zonedParts, type DayKey } from "./time";

export type ItemKind = "post" | "reminder";

export interface ItemFormValues {
  kind: ItemKind;
  title: string;
  status: CalendarItemStatus;
  day: DayKey;
  time: string;
  allDay: boolean;
  platforms: Platform[];
  format: ContentFormat | "";
  mode: Mode | "";
  /** Identifiants de `REMINDER_PRESETS` cochés. */
  reminders: string[];
  /** Rappel personnalisé, en minutes avant (vide : aucun). */
  customReminder: string;
  recurrence: RecurrencePreset;
  notes: string;
}

export function itemForm(
  item: CalendarItem | undefined,
  defaults: { day: DayKey; time?: string; mode?: Mode; kind?: ItemKind },
  reminders: readonly Reminder[],
  timeZone: string,
): ItemFormValues {
  if (!item) {
    return {
      kind: defaults.kind ?? "post",
      title: "",
      status: "idea",
      day: defaults.day,
      time: defaults.time ?? "18:00",
      allDay: false,
      platforms: defaults.kind === "reminder" ? [] : ["instagram"],
      format: "",
      mode: defaults.mode ?? "",
      reminders: defaults.kind === "reminder" ? ["0"] : ["-60"],
      customReminder: "",
      recurrence: { kind: "none" },
      notes: "",
    };
  }
  const parts = item.scheduledAt ? zonedParts(item.scheduledAt, timeZone) : undefined;
  const presets: string[] = [];
  let custom = "";
  for (const r of reminders) {
    const preset = REMINDER_PRESETS.find((p) => p.offsetMinutes === r.offsetMinutes);
    if (preset) presets.push(preset.id);
    else if (item.scheduledAt && r.offsetMinutes === eveOffset(item.scheduledAt, timeZone))
      presets.push(EVE_AT_18);
    else custom = String(-r.offsetMinutes);
  }
  return {
    kind: item.type === "reminder" ? "reminder" : "post",
    title: item.title,
    status: item.status,
    day: parts?.day ?? defaults.day,
    time: item.allDay || !parts ? (defaults.time ?? "18:00") : parts.time,
    allDay: item.allDay,
    platforms: [...item.platforms],
    format: item.format ?? "",
    mode: item.mode ?? "",
    reminders: [...new Set(presets)],
    customReminder: custom,
    recurrence: ruleToPreset(item.rrule),
    notes: item.notes ?? "",
  };
}

export function itemFormErrors(values: ItemFormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!values.title.trim()) errors.title = "Titre requis.";
  else if (values.title.trim().length > 140) errors.title = "140 caractères au maximum.";
  const undated = values.status === "to_confirm";
  if (!undated && !isDayKey(values.day)) errors.day = "Date requise.";
  if (!undated && !values.allDay && !isTime(values.time)) errors.time = "Heure invalide.";
  if (values.customReminder.trim()) {
    const minutes = Number(values.customReminder);
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > 60 * 24 * 30)
      errors.customReminder = "Nombre de minutes entre 0 et 43 200.";
  }
  if (values.recurrence.kind === "custom") {
    const error = ruleError(values.recurrence.rule);
    if (error) errors.recurrence = error;
  }
  if (values.recurrence.kind === "weekly" && values.recurrence.days.length === 0)
    errors.recurrence = "Cochez au moins un jour.";
  if (undated && values.recurrence.kind !== "none")
    errors.recurrence = "Un élément « À confirmer » n'a ni date ni récurrence.";
  return errors;
}

/** Décalages des rappels cochés (en minutes, négatifs avant l'heure). */
export function reminderOffsets(values: ItemFormValues, timeZone: string): number[] {
  if (values.status === "to_confirm") return [];
  const at = toUtcIso(values.day, values.allDay ? "09:00" : values.time, timeZone);
  const offsets = values.reminders.map((id) => presetOffset(id, at, timeZone));
  if (values.customReminder.trim()) offsets.push(-Number(values.customReminder));
  return [...new Set(offsets)];
}

/** Élément issu du formulaire : nouveau, ou modification de `existing`. */
export function itemFromForm(
  values: ItemFormValues,
  existing: CalendarItem | undefined,
  options: { now: Date; timeZone: string; id: string },
): CalendarItem {
  const undated = values.status === "to_confirm";
  const base = newItem(
    {
      type: values.kind,
      title: values.title,
      status: values.status,
      schedule: undated
        ? undefined
        : { day: values.day, time: values.allDay ? undefined : values.time },
      platforms: values.kind === "reminder" ? [] : values.platforms,
      format: values.kind === "reminder" || !values.format ? undefined : values.format,
      mode: values.mode || undefined,
      notes: values.notes,
      rrule: undated ? undefined : presetToRule(values.recurrence),
    },
    options.now,
    options.timeZone,
    existing?.id ?? options.id,
  );
  if (!existing) return base;
  // Seuls les champs du formulaire changent : texte, génération, campagne, catégorie,
  // combattants et occurrences retirées sont gardés.
  const sameRhythm =
    base.rrule && existing.rrule && ruleToPreset(existing.rrule).kind === values.recurrence.kind;
  return {
    ...existing,
    type: base.type,
    title: base.title,
    status: base.status,
    scheduledAt: base.scheduledAt,
    allDay: base.allDay,
    platforms: base.platforms,
    format: base.format,
    mode: base.mode,
    notes: base.notes,
    rrule: sameRhythm ? keepExdates(base.rrule!, existing.rrule!) : base.rrule,
    updatedAt: options.now.toISOString(),
  };
}

function keepExdates(rule: string, previous: string): string {
  const exdate = previous.split(/\r?\n/).find((l) => l.startsWith("EXDATE"));
  return exdate ? `${rule}\n${exdate}` : rule;
}
