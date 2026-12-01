import type { Fighter, HexEvent } from "@/types/domain";

let n = 0;
export const id = () => `00000000-0000-4000-9000-${String((n += 1)).padStart(12, "0")}`;
export const TODAY = "2026-12-01";
export const TZ = "Europe/Paris";

export function fighter(first: string, last: string, patch: Partial<Fighter> = {}): Fighter {
  return {
    id: id(),
    firstName: first,
    lastName: last,
    fightHistory: [],
    updatedAt: "2026-11-01T10:00:00.000Z",
    ...patch,
  };
}

export function event(patch: Partial<HexEvent> = {}): HexEvent {
  return {
    id: id(),
    name: "HEXAGONE MMA",
    number: 14,
    date: "2027-01-23",
    city: "Paris",
    venue: "Le Dôme",
    links: [],
    broadcasters: [],
    confirmedSchedule: false,
    fightCard: [],
    milestones: [],
    updatedAt: "2026-11-01T10:00:00.000Z",
    ...patch,
  };
}

export const PREFS = { maxPostsPerDay: 3, preferredTimes: {} };
