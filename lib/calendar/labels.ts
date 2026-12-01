/** Libellés français du calendrier (jours, mois, heures). Logique pure. */
import { addDays, daysBetween, type DayKey } from "./time";

const MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];
const SHORT_MONTHS = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
];
export const WEEKDAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
export const WEEKDAYS_SHORT = ["L", "M", "M", "J", "V", "S", "D"];

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
const parts = (day: DayKey) => day.split("-").map(Number) as [number, number, number];
const weekday = (day: DayKey) => {
  const [y, m, d] = parts(day);
  return WEEKDAYS[(new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7]!;
};

/** « 18 h », « 18 h 30 ». */
export function hourLabel(time: string): string {
  const [h, m] = time.split(":").map(Number) as [number, number];
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")}`;
}

/** « samedi 12 décembre » (l'année si elle diffère de celle de référence). */
export function longDay(day: DayKey, reference?: DayKey): string {
  const [y, m, d] = parts(day);
  const year = reference && reference.slice(0, 4) !== day.slice(0, 4) ? ` ${y}` : "";
  return `${weekday(day)} ${d === 1 ? "1er" : d} ${MONTHS[m - 1]}${year}`;
}

/** « Aujourd'hui », « Demain », « Hier », sinon « Samedi 12 décembre ». */
export function relativeDay(day: DayKey, today: DayKey): string {
  const diff = daysBetween(today, day);
  if (diff === 0) return "Aujourd'hui";
  if (diff === 1) return "Demain";
  if (diff === -1) return "Hier";
  return capitalize(longDay(day, today));
}

/** « Décembre 2026 ». */
export function monthLabel(day: DayKey): string {
  const [y, m] = parts(day);
  return `${capitalize(MONTHS[m - 1]!)} ${y}`;
}

/** « 30 nov. – 6 déc. 2026 », « 7 – 13 déc. 2026 ». */
export function weekLabel(start: DayKey): string {
  const end = addDays(start, 6);
  const [y1, m1, d1] = parts(start);
  const [y2, m2, d2] = parts(end);
  const short = (m: number) => SHORT_MONTHS[m - 1]!;
  if (m1 === m2) return `${d1} – ${d2} ${short(m2)} ${y2}`;
  if (y1 === y2) return `${d1} ${short(m1)} – ${d2} ${short(m2)} ${y2}`;
  return `${d1} ${short(m1)} ${y1} – ${d2} ${short(m2)} ${y2}`;
}

/** « jeudi 18 h » (bannière de déplacement), « jeudi » pour une journée entière. */
export function whenLabel(day: DayKey, time: string | undefined, today: DayKey): string {
  const base = Math.abs(daysBetween(today, day)) < 7 ? weekday(day) : longDay(day, today);
  const label =
    daysBetween(today, day) === 0 ? "aujourd'hui" : daysBetween(today, day) === 1 ? "demain" : base;
  return time ? `${label} ${hourLabel(time)}` : label;
}
