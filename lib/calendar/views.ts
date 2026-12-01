/**
 * Vues du calendrier (section 7.2) : occurrences d'une période, regroupement par jour,
 * agenda, filtres, surcharge et placement des blocs horaires. Logique pure.
 */
import type { Mode, Platform } from "@/types/domain";
import type { CalendarItem, CalendarItemStatus } from "@/types/v2";
import { isPost } from "./items";
import { relativeDay } from "./labels";
import { occurrences } from "./recurrence";
import { minutesOfDay, zonedParts, type DayKey } from "./time";

export type CalendarView = "day" | "week" | "month" | "agenda";
export const CALENDAR_VIEWS: readonly { value: CalendarView; label: string }[] = [
  { value: "day", label: "Jour" },
  { value: "week", label: "Semaine" },
  { value: "month", label: "Mois" },
  { value: "agenda", label: "Agenda" },
];

/** Une case du calendrier : un élément, ou une occurrence d'une série. */
export interface CalendarEntry {
  item: CalendarItem;
  /** Identifiant unique de la case (élément, ou élément + jour pour une série). */
  key: string;
  day: DayKey;
  /** Instant de l'occurrence ; absent pour une journée entière. */
  iso?: string;
  /** « HH:mm » ; absent pour une journée entière. */
  time?: string;
  /** Jour de l'occurrence, pour une série. */
  occurrence?: DayKey;
}

export interface CalendarFilters {
  platforms: Platform[];
  modes: Mode[];
  statuses: CalendarItemStatus[];
  campaignId?: string;
  eventId?: string;
}

export const EMPTY_FILTERS: CalendarFilters = { platforms: [], modes: [], statuses: [] };

export function activeFilterCount(filters: CalendarFilters): number {
  return (
    filters.platforms.length +
    filters.modes.length +
    filters.statuses.length +
    (filters.campaignId ? 1 : 0) +
    (filters.eventId ? 1 : 0)
  );
}

/** Les événements des fiches restent visibles, sauf filtre sur un autre événement. */
export function matchesFilters(item: CalendarItem, filters: CalendarFilters): boolean {
  if (filters.eventId && item.eventId !== filters.eventId) return false;
  if (item.type === "event") return !filters.campaignId;
  if (filters.platforms.length && !item.platforms.some((p) => filters.platforms.includes(p)))
    return false;
  if (filters.modes.length && (!item.mode || !filters.modes.includes(item.mode))) return false;
  if (filters.statuses.length && !filters.statuses.includes(item.status)) return false;
  if (filters.campaignId && item.campaignId !== filters.campaignId) return false;
  return true;
}

/** Cases d'une période (jours inclus), séries développées, triées par jour puis heure. */
export function entriesBetween(
  items: readonly CalendarItem[],
  from: DayKey,
  to: DayKey,
  timeZone: string,
): CalendarEntry[] {
  const entries: CalendarEntry[] = [];
  for (const item of items) {
    if (!item.scheduledAt) continue;
    const allDay = item.allDay || item.type === "event";
    if (item.rrule) {
      try {
        for (const o of occurrences(item.rrule, item.scheduledAt, from, to, timeZone)) {
          entries.push({
            item,
            key: `${item.id}@${o.day}`,
            day: o.day,
            iso: allDay ? undefined : o.iso,
            time: allDay ? undefined : zonedParts(o.iso, timeZone).time,
            occurrence: o.day,
          });
        }
      } catch {
        // Règle illisible (import manuel) : l'élément reste à sa date d'origine.
        pushSingle(entries, item, allDay, from, to, timeZone);
      }
      continue;
    }
    pushSingle(entries, item, allDay, from, to, timeZone);
  }
  return entries.sort(compareEntries);
}

function pushSingle(
  entries: CalendarEntry[],
  item: CalendarItem,
  allDay: boolean,
  from: DayKey,
  to: DayKey,
  timeZone: string,
) {
  const { day, time } = zonedParts(item.scheduledAt!, timeZone);
  if (day < from || day > to) return;
  entries.push({
    item,
    key: item.id,
    day,
    iso: allDay ? undefined : item.scheduledAt,
    time: allDay ? undefined : time,
  });
}

function compareEntries(a: CalendarEntry, b: CalendarEntry): number {
  if (a.day !== b.day) return a.day < b.day ? -1 : 1;
  const ta = a.time ?? "";
  const tb = b.time ?? "";
  if (ta !== tb) return ta < tb ? -1 : 1;
  return a.item.title.localeCompare(b.item.title, "fr");
}

export function groupByDay(entries: readonly CalendarEntry[]): Map<DayKey, CalendarEntry[]> {
  const days = new Map<DayKey, CalendarEntry[]>();
  for (const entry of entries) days.set(entry.day, [...(days.get(entry.day) ?? []), entry]);
  return days;
}

/** Éléments sans date : « À confirmer » et idées non planifiées (tête de l'agenda). */
export function toPlan(items: readonly CalendarItem[]): CalendarItem[] {
  return items
    .filter((i) => !i.scheduledAt && (i.status === "to_confirm" || i.status === "idea"))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export interface AgendaGroup {
  day: DayKey;
  label: string;
  entries: CalendarEntry[];
}

export function agendaGroups(entries: readonly CalendarEntry[], today: DayKey): AgendaGroup[] {
  return [...groupByDay(entries)].map(([day, list]) => ({
    day,
    label: relativeDay(day, today),
    entries: list,
  }));
}

/** Jours dont une plateforme dépasse le maximum de posts (badge de surcharge). */
export function overloadedDays(
  entries: readonly CalendarEntry[],
  maxPerDay: number,
): Map<DayKey, Platform[]> {
  const counts = new Map<string, number>();
  for (const { item, day } of entries) {
    if (!isPost(item) || item.status === "cancelled") continue;
    for (const platform of item.platforms) {
      const key = `${day}|${platform}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const result = new Map<DayKey, Platform[]>();
  for (const [key, count] of counts) {
    if (count <= maxPerDay) continue;
    const [day, platform] = key.split("|") as [DayKey, Platform];
    result.set(day, [...(result.get(day) ?? []), platform]);
  }
  return result;
}

export const DEFAULT_DURATION_MINUTES = 30;

export interface Block {
  entry: CalendarEntry;
  /** Position verticale et hauteur, en minutes depuis le début de la plage. */
  top: number;
  height: number;
  /** Colonne en cas de chevauchement, et nombre de colonnes du groupe. */
  lane: number;
  lanes: number;
}

/** Blocs horaires d'une journée dans la plage affichée (heures de début et de fin). */
export function layoutDay(
  entries: readonly CalendarEntry[],
  startHour: number,
  endHour: number,
  timeZone: string,
): Block[] {
  const span = (endHour - startHour) * 60;
  const timed = entries
    .filter((e) => e.iso)
    .map((entry) => {
      const raw = minutesOfDay(entry.iso!, timeZone) - startHour * 60;
      const top = Math.min(Math.max(raw, 0), span - DEFAULT_DURATION_MINUTES);
      return { entry, top, height: DEFAULT_DURATION_MINUTES, lane: 0, lanes: 1 };
    })
    .sort((a, b) => a.top - b.top);
  // Groupes de blocs qui se chevauchent : chacun prend une colonne.
  let group: Block[] = [];
  let groupEnd = -1;
  const flush = () => {
    for (const block of group) block.lanes = Math.max(...group.map((b) => b.lane)) + 1;
    group = [];
  };
  for (const block of timed) {
    if (block.top >= groupEnd) flush();
    const used = new Set(group.filter((b) => b.top + b.height > block.top).map((b) => b.lane));
    let lane = 0;
    while (used.has(lane)) lane += 1;
    block.lane = lane;
    group.push(block);
    groupEnd = Math.max(groupEnd, block.top + block.height);
  }
  flush();
  return timed;
}

/** Case d'un élément pris seul (fiche ouverte depuis une liste) : sa première date. */
export function entryForItem(
  item: CalendarItem,
  timeZone: string,
  fallback: DayKey,
): CalendarEntry {
  if (!item.scheduledAt) return { item, key: item.id, day: fallback };
  const allDay = item.allDay || item.type === "event";
  const { day, time } = zonedParts(item.scheduledAt, timeZone);
  return {
    item,
    key: item.id,
    day,
    iso: allDay ? undefined : item.scheduledAt,
    time: allDay ? undefined : time,
  };
}
