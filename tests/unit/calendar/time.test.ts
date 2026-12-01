import { describe, expect, it } from "vitest";
import {
  hourLabel,
  longDay,
  monthLabel,
  relativeDay,
  weekLabel,
  whenLabel,
} from "@/lib/calendar/labels";
import {
  addDays,
  addMonths,
  dayOf,
  minutesOfDay,
  monthGrid,
  shiftWallClock,
  startOfWeek,
  toUtcIso,
  weekDays,
  zonedParts,
} from "@/lib/calendar/time";

const TZ = "Europe/Paris";

describe("fuseau Europe/Paris", () => {
  it("stocke en UTC, affiche en heure de Paris (été et hiver)", () => {
    expect(toUtcIso("2026-07-14", "18:00", TZ)).toBe("2026-07-14T16:00:00.000Z");
    expect(toUtcIso("2026-12-12", "18:00", TZ)).toBe("2026-12-12T17:00:00.000Z");
    expect(zonedParts("2026-12-12T17:00:00.000Z", TZ)).toEqual({
      day: "2026-12-12",
      time: "18:00",
    });
    // Une date seule reste sur son jour, sans décalage.
    expect(dayOf("2026-12-12", TZ)).toBe("2026-12-12");
    expect(dayOf("2026-12-12T23:30:00.000Z", TZ)).toBe("2026-12-13");
  });

  it("changement d'heure de fin octobre : un post à 18 h Paris reste à 18 h Paris", () => {
    // Samedi 24 octobre 2026, heure d'été (UTC+2).
    const saturday = toUtcIso("2026-10-24", "18:00", TZ);
    expect(saturday).toBe("2026-10-24T16:00:00.000Z");
    // Déplacé d'un jour, puis d'une semaine : le dimanche 25 passe à l'heure d'hiver (UTC+1).
    const sunday = shiftWallClock(saturday, { days: 1 }, TZ);
    expect(sunday).toBe("2026-10-25T17:00:00.000Z");
    expect(zonedParts(sunday, TZ).time).toBe("18:00");
    const nextWeek = shiftWallClock(saturday, { days: 7 }, TZ);
    expect(zonedParts(nextWeek, TZ)).toEqual({ day: "2026-10-31", time: "18:00" });
    // Changement d'heure de printemps (29 mars 2026).
    const spring = shiftWallClock(toUtcIso("2026-03-28", "18:00", TZ), { days: 1 }, TZ);
    expect(zonedParts(spring, TZ)).toEqual({ day: "2026-03-29", time: "18:00" });
  });

  it("décalage en minutes qui franchit minuit", () => {
    const late = toUtcIso("2026-12-12", "23:30", TZ);
    expect(zonedParts(shiftWallClock(late, { minutes: 60 }, TZ), TZ)).toEqual({
      day: "2026-12-13",
      time: "00:30",
    });
    expect(zonedParts(shiftWallClock(late, { minutes: -24 * 60 }, TZ), TZ).day).toBe("2026-12-11");
    expect(minutesOfDay(late, TZ)).toBe(23 * 60 + 30);
  });
});

describe("jours, semaines, mois", () => {
  it("semaine du lundi au dimanche", () => {
    expect(startOfWeek("2026-12-03")).toBe("2026-11-30");
    expect(startOfWeek("2026-11-30")).toBe("2026-11-30");
    expect(startOfWeek("2026-12-06")).toBe("2026-11-30");
    expect(weekDays("2026-12-03")).toHaveLength(7);
    expect(weekDays("2026-12-03")[6]).toBe("2026-12-06");
  });

  it("grille du mois : lignes complètes du lundi au dimanche", () => {
    const grid = monthGrid("2026-12-15");
    expect(grid[0]![0]).toBe("2026-11-30");
    expect(grid.at(-1)![6]).toBe("2027-01-03");
    expect(grid.every((w) => w.length === 7)).toBe(true);
    expect(monthGrid("2027-02-10")).toHaveLength(4); // février 2027 : du lundi 1er au dimanche 28
  });

  it("additions de jours et de mois", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-12-15", -12)).toBe("2025-12-15");
  });
});

describe("libellés", () => {
  it("heures, jours et périodes en français", () => {
    expect(hourLabel("18:00")).toBe("18 h");
    expect(hourLabel("09:05")).toBe("9 h 05");
    expect(relativeDay("2026-12-03", "2026-12-03")).toBe("Aujourd'hui");
    expect(relativeDay("2026-12-04", "2026-12-03")).toBe("Demain");
    expect(relativeDay("2026-12-12", "2026-12-03")).toBe("Samedi 12 décembre");
    expect(relativeDay("2027-01-01", "2026-12-03")).toBe("Vendredi 1er janvier 2027");
    expect(longDay("2026-12-12")).toBe("samedi 12 décembre");
    expect(monthLabel("2026-12-03")).toBe("Décembre 2026");
    expect(weekLabel("2026-11-30")).toBe("30 nov. – 6 déc. 2026");
    expect(weekLabel("2026-12-07")).toBe("7 – 13 déc. 2026");
    expect(whenLabel("2026-12-03", "18:00", "2026-11-30")).toBe("jeudi 18 h");
    expect(whenLabel("2026-12-01", "09:30", "2026-11-30")).toBe("demain 9 h 30");
  });
});

describe("périodes", () => {
  it("bornes, navigation et libellé de chaque vue", async () => {
    const { periodLabel, periodRange, stepPeriod } = await import("@/lib/calendar/period");
    expect(periodRange("week", "2026-12-03")).toEqual({ from: "2026-11-30", to: "2026-12-06" });
    expect(periodRange("month", "2026-12-15")).toEqual({ from: "2026-11-30", to: "2027-01-03" });
    expect(periodRange("agenda", "2026-12-03").to).toBe("2026-12-30");
    expect(stepPeriod("month", "2026-12-31", 1)).toBe("2027-01-31");
    expect(stepPeriod("agenda", "2026-12-03", -1)).toBe("2026-11-05");
    expect(periodLabel("day", "2026-12-04", "2026-12-03")).toBe("Demain");
    expect(periodLabel("agenda", "2026-12-03", "2026-12-03")).toBe("Les 4 prochaines semaines");
    expect(periodLabel("month", "2026-12-03", "2026-12-03")).toBe("Décembre 2026");
  });
});
