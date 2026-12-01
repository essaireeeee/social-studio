import type { CalendarItem } from "@/types/v2";

export const TZ = "Europe/Paris";
export const NOW = new Date("2026-12-03T09:00:00.000Z"); // jeudi 3 décembre, 10 h à Paris

let n = 0;
export const id = () => `00000000-0000-4000-8000-${String((n += 1)).padStart(12, "0")}`;

export function item(patch: Partial<CalendarItem> = {}): CalendarItem {
  return {
    id: id(),
    type: "post",
    status: "ready",
    title: "Présentation de Karim Fictif",
    scheduledAt: "2026-12-04T17:00:00.000Z", // vendredi 18 h
    allDay: false,
    platforms: ["instagram"],
    mode: "daily",
    fighterIds: [],
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    ...patch,
  };
}
