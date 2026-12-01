/**
 * Modifier un élément ou une occurrence d'une série (section 7.3) : « Cette occurrence »
 * détache l'occurrence en élément simple, « Toutes les suivantes » coupe la série et en
 * démarre une nouvelle. Logique pure : renvoie les éléments à enregistrer.
 */
import type { CalendarItem } from "@/types/v2";
import { endBefore, excludeDay, parseRecurrence, formatRecurrence } from "./recurrence";
import {
  addDays,
  dayOf,
  daysBetween,
  isDateOnly,
  minutesOfDay,
  shiftWallClock,
  type DayKey,
} from "./time";

export type EditScope = "this" | "following" | "all";

export interface EditResult {
  /** Éléments existants modifiés. */
  updated: CalendarItem[];
  /** Éléments créés (occurrence détachée, nouvelle série). */
  created: CalendarItem[];
  /** Éléments supprimés. */
  deleted: string[];
}

const touch = (item: CalendarItem, now: Date): CalendarItem => ({
  ...item,
  updatedAt: now.toISOString(),
});

/**
 * Nouvelle date d'une série quand une de ses occurrences est déplacée : le même écart
 * (jours et minutes murales) appliqué au début de la série.
 */
export function shiftSeriesStart(
  seriesStart: string,
  occurrenceIso: string,
  movedTo: string,
  timeZone: string,
): string {
  const days = daysBetween(dayOf(occurrenceIso, timeZone), dayOf(movedTo, timeZone));
  // Série sur la journée entière : seul le jour bouge.
  if (isDateOnly(seriesStart) && isDateOnly(movedTo)) return addDays(seriesStart, days);
  const minutes = minutesOfDay(movedTo, timeZone) - minutesOfDay(occurrenceIso, timeZone);
  return shiftWallClock(seriesStart, { days, minutes }, timeZone);
}

/**
 * Applique `patch` à l'élément, ou à l'occurrence `occurrence` (jour) d'une série.
 * `occurrenceIso` : instant de l'occurrence (sert de date à l'élément détaché).
 */
export function editItem(
  item: CalendarItem,
  patch: Partial<CalendarItem>,
  options: {
    scope: EditScope;
    occurrence?: DayKey;
    occurrenceIso?: string;
    now: Date;
    timeZone: string;
    makeId: () => string;
  },
): EditResult {
  const { scope, occurrence, occurrenceIso, now, timeZone, makeId } = options;
  const series = Boolean(item.rrule && occurrence && occurrenceIso);
  if (!series || scope === "all") {
    let next = { ...item, ...patch };
    // Série déplacée depuis une occurrence : tout le rythme glisse du même écart.
    if (series && patch.scheduledAt && item.scheduledAt) {
      next = {
        ...next,
        scheduledAt: shiftSeriesStart(
          item.scheduledAt,
          occurrenceIso!,
          patch.scheduledAt,
          timeZone,
        ),
      };
    }
    return { updated: [touch(next, now)], created: [], deleted: [] };
  }
  const first = occurrence === dayOf(item.scheduledAt!, timeZone);
  if (scope === "following" && first) {
    return editItem(item, patch, { ...options, scope: "all" });
  }
  const stamp = now.toISOString();
  const base = {
    ...item,
    id: makeId(),
    scheduledAt: occurrenceIso,
    createdAt: stamp,
    updatedAt: stamp,
  };
  if (scope === "this") {
    const detached: CalendarItem = { ...base, ...patch, rrule: undefined };
    return {
      updated: [touch({ ...item, rrule: excludeDay(item.rrule!, occurrence!) }, now)],
      created: [detached],
      deleted: [],
    };
  }
  // Toutes les suivantes : l'ancienne série s'arrête la veille, une nouvelle commence.
  const parsed = parseRecurrence(item.rrule!);
  const rule = parsed.rule
    .split(";")
    // Une fin fixe (UNTIL) est gardée ; un nombre d'occurrences (COUNT) ne se transpose pas.
    .filter((p) => !/^COUNT=/.test(p))
    .join(";");
  const following: CalendarItem = {
    ...base,
    rrule: formatRecurrence({ rule, exdates: parsed.exdates.filter((d) => d > occurrence!) }),
    ...patch,
  };
  return {
    updated: [touch({ ...item, rrule: endBefore(item.rrule!, occurrence!) }, now)],
    created: [following],
    deleted: [],
  };
}

/** Supprimer l'élément, une occurrence ou les suivantes. */
export function removeItem(
  item: CalendarItem,
  options: { scope: EditScope; occurrence?: DayKey; now: Date; timeZone: string },
): EditResult {
  const { scope, occurrence, now, timeZone } = options;
  if (!item.rrule || !occurrence || scope === "all") {
    return { updated: [], created: [], deleted: [item.id] };
  }
  if (scope === "this") {
    return {
      updated: [touch({ ...item, rrule: excludeDay(item.rrule, occurrence) }, now)],
      created: [],
      deleted: [],
    };
  }
  if (occurrence === dayOf(item.scheduledAt!, timeZone)) {
    return { updated: [], created: [], deleted: [item.id] };
  }
  return {
    updated: [touch({ ...item, rrule: endBefore(item.rrule, occurrence) }, now)],
    created: [],
    deleted: [],
  };
}
