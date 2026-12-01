/**
 * Rappels (section 7.5) : préréglages, calcul de l'heure de déclenchement, rappels échus.
 * L'heure de déclenchement se calcule en heure murale : « 1 h avant » un post de 18 h sonne
 * à 17 h, même la semaine du changement d'heure. Logique pure.
 */
import type { CalendarItem, Reminder } from "@/types/v2";
import { nextOccurrence } from "./recurrence";
import { minutesOfDay, shiftWallClock } from "./time";

export const EVE_AT_18 = "eve-18";

export interface ReminderPreset {
  id: string;
  label: string;
  /** Décalage fixe en minutes ; « La veille 18 h » se calcule selon l'heure du post. */
  offsetMinutes?: number;
}

export const REMINDER_PRESETS: readonly ReminderPreset[] = [
  { id: "0", label: "À l'heure", offsetMinutes: 0 },
  { id: "-15", label: "15 min avant", offsetMinutes: -15 },
  { id: "-60", label: "1 h avant", offsetMinutes: -60 },
  { id: EVE_AT_18, label: "La veille 18 h" },
];

/** Décalage de « La veille à 18 h » pour un post donné (en minutes, négatif). */
export function eveOffset(scheduledAt: string, timeZone: string): number {
  return -(minutesOfDay(scheduledAt, timeZone) + 6 * 60);
}

export function presetOffset(presetId: string, scheduledAt: string, timeZone: string): number {
  if (presetId === EVE_AT_18) return eveOffset(scheduledAt, timeZone);
  return Number(REMINDER_PRESETS.find((p) => p.id === presetId)?.offsetMinutes ?? presetId);
}

/** « À l'heure », « 15 min avant », « 1 h avant », « La veille 18 h », « 2 j avant »… */
export function reminderLabel(
  offsetMinutes: number,
  scheduledAt: string,
  timeZone: string,
): string {
  if (offsetMinutes === 0) return "À l'heure";
  if (offsetMinutes === eveOffset(scheduledAt, timeZone)) return "La veille 18 h";
  const before = -offsetMinutes;
  if (before < 0) return `${-before} min après`;
  if (before % 1440 === 0) return `${before / 1440} j avant`;
  if (before % 60 === 0) return `${before / 60} h avant`;
  return `${before} min avant`;
}

/** Instant de déclenchement pour une occurrence donnée. */
export function fireAtFor(occurrenceIso: string, offsetMinutes: number, timeZone: string): string {
  return shiftWallClock(occurrenceIso, { minutes: offsetMinutes }, timeZone);
}

/**
 * Occurrence visée par un rappel : la date de l'élément, ou pour une série la première
 * occurrence dont le rappel n'est pas encore passé.
 */
export function targetOccurrence(
  item: CalendarItem,
  offsetMinutes: number,
  now: Date,
  timeZone: string,
): string | undefined {
  if (!item.scheduledAt) return undefined;
  if (!item.rrule) return item.scheduledAt;
  // Rappel encore à venir : occurrence + décalage > maintenant, soit occurrence > maintenant − décalage.
  const after = shiftWallClock(now.toISOString(), { minutes: -offsetMinutes }, timeZone);
  const first = new Date(item.scheduledAt).getTime() > new Date(after).getTime();
  return first ? item.scheduledAt : nextOccurrence(item.rrule, item.scheduledAt, after, timeZone);
}

export function buildReminders(
  item: CalendarItem,
  offsets: readonly number[],
  now: Date,
  timeZone: string,
  makeId: () => string,
): Reminder[] {
  return [...new Set(offsets)].flatMap((offsetMinutes) => {
    const occurrence = targetOccurrence(item, offsetMinutes, now, timeZone);
    if (!occurrence) return [];
    const fireAt = fireAtFor(occurrence, offsetMinutes, timeZone);
    // Un rappel déjà passé à sa création ne sonnerait que pour rien.
    if (new Date(fireAt).getTime() < now.getTime()) return [];
    return [
      {
        id: makeId(),
        calendarItemId: item.id,
        offsetMinutes,
        fireAt,
        channels: ["in_app" as const],
      },
    ];
  });
}

/** Rappels recalculés après un déplacement : ceux qui redeviennent futurs sonneront à nouveau. */
export function rescheduleReminders(
  reminders: readonly Reminder[],
  item: CalendarItem,
  now: Date,
  timeZone: string,
): Reminder[] {
  return reminders.flatMap((reminder) => {
    const occurrence = targetOccurrence(item, reminder.offsetMinutes, now, timeZone);
    if (!occurrence) return [];
    const fireAt = fireAtFor(occurrence, reminder.offsetMinutes, timeZone);
    const future = new Date(fireAt).getTime() > now.getTime();
    return [
      {
        ...reminder,
        fireAt,
        firedAt: future ? undefined : reminder.firedAt,
        dismissedAt: future ? undefined : reminder.dismissedAt,
        snoozedUntil: undefined,
      },
    ];
  });
}

export function isDue(reminder: Reminder, now: Date): boolean {
  if (reminder.firedAt || reminder.dismissedAt) return false;
  const at = reminder.snoozedUntil ?? reminder.fireAt;
  return new Date(at).getTime() <= now.getTime();
}

/** Rappels affichés et pas encore vus : pastille de l'onglet Calendrier. */
export const isPending = (reminder: Reminder): boolean =>
  Boolean(reminder.firedAt) && !reminder.dismissedAt;

export function snooze(reminder: Reminder, now: Date, minutes = 10): Reminder {
  return {
    ...reminder,
    firedAt: undefined,
    snoozedUntil: new Date(now.getTime() + minutes * 60_000).toISOString(),
  };
}

/**
 * « Vu » : un rappel simple est classé ; celui d'une série passe à l'occurrence suivante.
 */
export function dismiss(
  reminder: Reminder,
  item: CalendarItem | undefined,
  now: Date,
  timeZone: string,
): Reminder {
  if (item?.rrule && item.scheduledAt) {
    const occurrence = targetOccurrence(item, reminder.offsetMinutes, now, timeZone);
    if (occurrence) {
      const fireAt = fireAtFor(occurrence, reminder.offsetMinutes, timeZone);
      if (new Date(fireAt).getTime() > now.getTime()) {
        return {
          ...reminder,
          fireAt,
          firedAt: undefined,
          dismissedAt: undefined,
          snoozedUntil: undefined,
        };
      }
    }
  }
  return { ...reminder, dismissedAt: now.toISOString() };
}
