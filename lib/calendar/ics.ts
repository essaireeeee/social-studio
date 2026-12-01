/**
 * Export calendrier (section 7.5) : `.ics` avec un `VALARM` par rappel, le texte du post dans
 * la description, le statut, et un `UID` stable pour qu'une réimportation mette à jour
 * l'événement au lieu de le dupliquer. Lien « Ajouter à Google Agenda » en alternative.
 * Une série est exportée en heure locale (« flottante ») : le téléphone la place à la même
 * heure murale toute l'année.
 */
import { createEvents, type DateArray, type EventAttributes } from "ics";
import type { CalendarItem, CalendarItemStatus, Reminder } from "@/types/v2";
import { PLATFORM_LABELS, STATUS_LABELS } from "./items";
import { parseRecurrence } from "./recurrence";
import { addDays, isDateOnly, zonedParts, type DayKey } from "./time";

export const ICS_PRODUCT_ID = "hexagone-social-studio/calendrier";
export const ICS_CALENDAR_NAME = "HEXAGONE MMA · Calendrier éditorial";
const DURATION_MINUTES = 30;

export const icsUid = (item: Pick<CalendarItem, "id">): string =>
  `${item.id}@hexagone-social-studio`;

const ICS_STATUS: Record<CalendarItemStatus, EventAttributes["status"]> = {
  idea: "TENTATIVE",
  to_confirm: "TENTATIVE",
  draft: "TENTATIVE",
  ready: "CONFIRMED",
  published: "CONFIRMED",
  missed: "TENTATIVE",
  cancelled: "CANCELLED",
};

const dayArray = (day: DayKey): DateArray => day.split("-").map(Number) as [number, number, number];
const utcArray = (iso: string): DateArray => {
  const d = new Date(iso);
  return [
    d.getUTCFullYear(),
    d.getUTCMonth() + 1,
    d.getUTCDate(),
    d.getUTCHours(),
    d.getUTCMinutes(),
  ];
};

export function icsDescription(item: CalendarItem): string {
  const lines = [
    item.finalText?.trim(),
    "",
    `Statut : ${STATUS_LABELS[item.status]}`,
    item.platforms.length
      ? `Plateformes : ${item.platforms.map((p) => PLATFORM_LABELS[p]).join(", ")}`
      : undefined,
    item.notes ? `Notes : ${item.notes}` : undefined,
    "L'application ne publie rien : publiez vous-même, puis marquez le post comme publié.",
  ];
  return lines
    .filter((l) => l !== undefined)
    .join("\n")
    .trim();
}

function alarmsFor(item: CalendarItem, reminders: readonly Reminder[]): EventAttributes["alarms"] {
  return reminders
    .filter((r) => r.calendarItemId === item.id)
    .map((r) => ({
      action: "display" as const,
      description: `Rappel : ${item.title}`,
      trigger: { minutes: Math.abs(r.offsetMinutes), before: r.offsetMinutes <= 0 },
    }));
}

function eventFor(
  item: CalendarItem,
  reminders: readonly Reminder[],
  timeZone: string,
): EventAttributes {
  const scheduledAt = item.scheduledAt!;
  const common = {
    uid: icsUid(item),
    title: item.title,
    description: icsDescription(item),
    status: ICS_STATUS[item.status],
    alarms: alarmsFor(item, reminders),
    productId: ICS_PRODUCT_ID,
    calName: ICS_CALENDAR_NAME,
    lastModified: utcArray(item.updatedAt),
    // Croît à chaque modification : l'agenda remplace l'ancienne version.
    sequence: Math.max(
      0,
      Math.floor((Date.parse(item.updatedAt) - Date.parse(item.createdAt)) / 1000),
    ),
    ...(item.publishedUrl ? { url: item.publishedUrl } : {}),
    ...(item.rrule ? { recurrenceRule: parseRecurrence(item.rrule).rule } : {}),
  };
  if (item.allDay || isDateOnly(scheduledAt)) {
    const day = zonedParts(scheduledAt, timeZone).day;
    return { ...common, start: dayArray(day), end: dayArray(addDays(day, 1)) };
  }
  if (item.rrule) {
    const { day, time } = zonedParts(scheduledAt, timeZone);
    const [h, m] = time.split(":").map(Number) as [number, number];
    return {
      ...common,
      start: [...dayArray(day), h, m] as DateArray,
      startInputType: "local",
      startOutputType: "local",
      duration: { minutes: DURATION_MINUTES },
    };
  }
  return {
    ...common,
    start: utcArray(scheduledAt),
    startInputType: "utc",
    startOutputType: "utc",
    duration: { minutes: DURATION_MINUTES },
  };
}

/** Occurrences retirées d'une série : `EXDATE` en heure locale, ajouté après la règle. */
function withExdates(ics: string, items: readonly CalendarItem[], timeZone: string): string {
  let out = ics;
  for (const item of items) {
    if (!item.rrule || !item.scheduledAt) continue;
    const { exdates } = parseRecurrence(item.rrule);
    if (exdates.length === 0) continue;
    const time = item.allDay
      ? ""
      : `T${zonedParts(item.scheduledAt, timeZone).time.replace(":", "")}00`;
    const line = item.allDay
      ? `EXDATE;VALUE=DATE:${exdates.map((d) => d.replaceAll("-", "")).join(",")}`
      : `EXDATE:${exdates.map((d) => `${d.replaceAll("-", "")}${time}`).join(",")}`;
    const uid = `UID:${icsUid(item)}`;
    const blocks = out.split("BEGIN:VEVENT");
    out = blocks
      .map((block) =>
        block.includes(uid) ? block.replace(/(RRULE:[^\r\n]*\r\n)/, `$1${line}\r\n`) : block,
      )
      .join("BEGIN:VEVENT");
  }
  return out;
}

/** Fichier `.ics` d'une sélection d'éléments (les éléments sans date sont ignorés). */
export function buildIcs(
  items: readonly CalendarItem[],
  reminders: readonly Reminder[],
  timeZone: string,
): { ok: true; ics: string; count: number } | { ok: false; error: string } {
  const dated = items.filter((i) => i.scheduledAt && i.type !== "event");
  if (dated.length === 0) return { ok: false, error: "Aucun élément daté à exporter." };
  const { error, value } = createEvents(dated.map((item) => eventFor(item, reminders, timeZone)));
  if (error || !value) return { ok: false, error: "Export impossible : un élément est invalide." };
  return { ok: true, ics: withExdates(value, dated, timeZone), count: dated.length };
}

const googleStamp = (day: DayKey, time?: string) =>
  `${day.replaceAll("-", "")}${time ? `T${time.replace(":", "")}00` : ""}`;

/** Lien de création d'un événement Google Agenda, pré-rempli (heure murale + fuseau). */
export function googleCalendarUrl(item: CalendarItem, timeZone: string): string | undefined {
  if (!item.scheduledAt) return undefined;
  const { day, time } = zonedParts(item.scheduledAt, timeZone);
  const allDay = item.allDay || isDateOnly(item.scheduledAt);
  let dates: string;
  if (allDay) dates = `${googleStamp(day)}/${googleStamp(addDays(day, 1))}`;
  else {
    const [h, m] = time.split(":").map(Number) as [number, number];
    const end = h * 60 + m + DURATION_MINUTES;
    const endDay = end >= 1440 ? addDays(day, 1) : day;
    const endTime = `${String(Math.floor((end % 1440) / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
    dates = `${googleStamp(day, time)}/${googleStamp(endDay, endTime)}`;
  }
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: item.title,
    dates,
    details: icsDescription(item),
    ctz: timeZone,
  });
  if (item.rrule) params.set("recur", `RRULE:${parseRecurrence(item.rrule).rule}`);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** « calendrier-hexagone-2026-12-03.ics ». */
export function icsFileName(label: string): string {
  const slug = label
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${slug || "calendrier"}.ics`;
}
