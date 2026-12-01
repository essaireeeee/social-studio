/** Période affichée par chaque vue : bornes, pas de navigation, libellé. Logique pure. */
import { longDay, monthLabel, relativeDay, weekLabel } from "./labels";
import { addDays, addMonths, monthGrid, startOfWeek, type DayKey } from "./time";
import type { CalendarView } from "./views";

/** L'agenda couvre quatre semaines à partir du jour choisi. */
export const AGENDA_DAYS = 28;

export function periodRange(view: CalendarView, anchor: DayKey): { from: DayKey; to: DayKey } {
  switch (view) {
    case "day":
      return { from: anchor, to: anchor };
    case "week":
      return { from: startOfWeek(anchor), to: addDays(startOfWeek(anchor), 6) };
    case "month": {
      const grid = monthGrid(anchor);
      return { from: grid[0]![0]!, to: grid.at(-1)![6]! };
    }
    case "agenda":
      return { from: anchor, to: addDays(anchor, AGENDA_DAYS - 1) };
  }
}

export function stepPeriod(view: CalendarView, anchor: DayKey, direction: 1 | -1): DayKey {
  switch (view) {
    case "day":
      return addDays(anchor, direction);
    case "week":
      return addDays(anchor, 7 * direction);
    case "month":
      return addMonths(anchor, direction);
    case "agenda":
      return addDays(anchor, AGENDA_DAYS * direction);
  }
}

export function periodLabel(view: CalendarView, anchor: DayKey, today: DayKey): string {
  switch (view) {
    case "day":
      return relativeDay(anchor, today);
    case "week":
      return weekLabel(startOfWeek(anchor));
    case "month":
      return monthLabel(anchor);
    case "agenda":
      return anchor === today
        ? "Les 4 prochaines semaines"
        : `4 semaines à partir du ${longDay(anchor, today)}`;
  }
}
