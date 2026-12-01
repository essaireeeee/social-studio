/**
 * Dates du calendrier (section 1.3) : stockées en ISO 8601 UTC, affichées dans le fuseau
 * configuré (Europe/Paris par défaut). Un jour est une clé « AAAA-MM-JJ » du fuseau
 * d'affichage ; les calculs de jours se font sur ces clés, jamais en ajoutant 24 h, pour
 * traverser les changements d'heure sans décaler l'heure murale.
 */
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

export const DEFAULT_TIME_ZONE = "Europe/Paris";

export type DayKey = string;
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const isDayKey = (value: string): value is DayKey => DAY_KEY.test(value);
export const isTime = (value: string): boolean => TIME.test(value);
/** Une date seule (« 2026-12-12 ») : journée entière, sans fuseau. */
export const isDateOnly = (iso: string): boolean => DAY_KEY.test(iso);

/** Jour et heure murale d'un instant dans le fuseau donné. */
export function zonedParts(iso: string, timeZone: string): { day: DayKey; time: string } {
  if (isDateOnly(iso)) return { day: iso, time: "00:00" };
  const date = new Date(iso);
  return {
    day: formatInTimeZone(date, timeZone, "yyyy-MM-dd"),
    time: formatInTimeZone(date, timeZone, "HH:mm"),
  };
}

export const dayOf = (iso: string, timeZone: string): DayKey => zonedParts(iso, timeZone).day;

/** Instant UTC d'un jour et d'une heure murale du fuseau. */
export function toUtcIso(day: DayKey, time: string, timeZone: string): string {
  return fromZonedTime(`${day}T${time}:00`, timeZone).toISOString();
}

export function todayKey(now: Date, timeZone: string): DayKey {
  return formatInTimeZone(now, timeZone, "yyyy-MM-dd");
}

function utcDate(day: DayKey): Date {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d));
}
const keyOf = (date: Date): DayKey => date.toISOString().slice(0, 10);

export function addDays(day: DayKey, days: number): DayKey {
  const date = utcDate(day);
  date.setUTCDate(date.getUTCDate() + days);
  return keyOf(date);
}

export function addMonths(day: DayKey, months: number): DayKey {
  const date = utcDate(day);
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0));
  target.setUTCDate(Math.min(date.getUTCDate(), last.getUTCDate()));
  return keyOf(target);
}

/** 0 = lundi … 6 = dimanche. */
export function weekdayIndex(day: DayKey): number {
  return (utcDate(day).getUTCDay() + 6) % 7;
}

export const startOfWeek = (day: DayKey): DayKey => addDays(day, -weekdayIndex(day));
export const weekDays = (day: DayKey): DayKey[] =>
  Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(day), i));
export const startOfMonth = (day: DayKey): DayKey => `${day.slice(0, 7)}-01`;
export const daysBetween = (from: DayKey, to: DayKey): number =>
  Math.round((utcDate(to).getTime() - utcDate(from).getTime()) / 86_400_000);

/** Grille du mois : semaines du lundi au dimanche couvrant tout le mois (4 à 6 lignes). */
export function monthGrid(day: DayKey): DayKey[][] {
  const first = startOfMonth(day);
  const next = startOfMonth(addMonths(first, 1));
  const weeks: DayKey[][] = [];
  for (let start = startOfWeek(first); start < next; start = addDays(start, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(start, i)));
  }
  return weeks;
}

export const sameMonth = (a: DayKey, b: DayKey): boolean => a.slice(0, 7) === b.slice(0, 7);

/** Minutes depuis minuit (heure murale). */
export function minutesOfDay(iso: string, timeZone: string): number {
  const [h, m] = zonedParts(iso, timeZone).time.split(":").map(Number) as [number, number];
  return h * 60 + m;
}

export function timeFromMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Décale un instant en heure murale : `days` jours et `minutes` minutes plus tard, à la même
 * heure affichée même si un changement d'heure tombe entre les deux.
 */
export function shiftWallClock(
  iso: string,
  shift: { days?: number; minutes?: number },
  timeZone: string,
): string {
  const { day, time } = zonedParts(iso, timeZone);
  const [h, m] = time.split(":").map(Number) as [number, number];
  const total = h * 60 + m + (shift.minutes ?? 0);
  const dayShift = Math.floor(total / 1440);
  const minutes = ((total % 1440) + 1440) % 1440;
  return toUtcIso(addDays(day, (shift.days ?? 0) + dayShift), timeFromMinutes(minutes), timeZone);
}
