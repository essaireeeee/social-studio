import { describe, expect, it } from "vitest";
import {
  describeRecurrence,
  endBefore,
  excludeDay,
  nextOccurrence,
  occurrences,
  parseRecurrence,
  presetToRule,
  ruleError,
  ruleToPreset,
} from "@/lib/calendar/recurrence";
import { toUtcIso, zonedParts } from "@/lib/calendar/time";
import { TZ } from "./fixtures";

describe("récurrence", () => {
  it("préréglages ↔ règles RFC 5545", () => {
    expect(presetToRule({ kind: "daily" })).toBe("FREQ=DAILY");
    expect(presetToRule({ kind: "weekly", days: [2, 0] })).toBe("FREQ=WEEKLY;BYDAY=MO,WE");
    expect(presetToRule({ kind: "monthly" })).toBe("FREQ=MONTHLY");
    expect(presetToRule({ kind: "none" })).toBeUndefined();
    expect(ruleToPreset("FREQ=WEEKLY;BYDAY=MO,WE")).toEqual({ kind: "weekly", days: [0, 2] });
    expect(ruleToPreset("FREQ=DAILY\nEXDATE;VALUE=DATE:20261207")).toEqual({ kind: "daily" });
    expect(ruleToPreset("FREQ=WEEKLY;INTERVAL=2")).toEqual({
      kind: "custom",
      rule: "FREQ=WEEKLY;INTERVAL=2",
    });
    expect(describeRecurrence("FREQ=WEEKLY;BYDAY=MO")).toBe("Chaque semaine : lundi");
    expect(describeRecurrence(undefined)).toBe("Jamais");
  });

  it("valide une règle personnalisée", () => {
    expect(ruleError("FREQ=WEEKLY;INTERVAL=2")).toBeNull();
    expect(ruleError("FREQ=HOURLY")).toMatch(/trop rapprochée/);
    expect(ruleError("BONJOUR=1")).toMatch(/illisible/);
    expect(ruleError("INTERVAL=2")).toMatch(/Fréquence absente/);
  });

  it("« Récap du lundi » à 18 h : même heure de Paris avant et après le changement d'heure", () => {
    const start = toUtcIso("2026-10-19", "18:00", TZ); // lundi, heure d'été
    const list = occurrences("FREQ=WEEKLY;BYDAY=MO", start, "2026-10-01", "2026-11-10", TZ);
    expect(list.map((o) => o.day)).toEqual([
      "2026-10-19",
      "2026-10-26",
      "2026-11-02",
      "2026-11-09",
    ]);
    expect(list.map((o) => zonedParts(o.iso, TZ).time)).toEqual([
      "18:00",
      "18:00",
      "18:00",
      "18:00",
    ]);
    expect(list[0]!.iso).toBe("2026-10-19T16:00:00.000Z");
    expect(list[1]!.iso).toBe("2026-10-26T17:00:00.000Z");
  });

  it("cette occurrence / toutes les suivantes", () => {
    const start = toUtcIso("2026-11-30", "09:00", TZ);
    const excluded = excludeDay("FREQ=DAILY", "2026-12-02");
    expect(parseRecurrence(excluded)).toEqual({ rule: "FREQ=DAILY", exdates: ["2026-12-02"] });
    expect(occurrences(excluded, start, "2026-11-30", "2026-12-03", TZ).map((o) => o.day)).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-03",
    ]);
    const ended = endBefore(excluded, "2026-12-03");
    expect(occurrences(ended, start, "2026-11-30", "2026-12-10", TZ).map((o) => o.day)).toEqual([
      "2026-11-30",
      "2026-12-01",
    ]);
  });

  it("prochaine occurrence après un instant", () => {
    const start = toUtcIso("2026-11-30", "18:00", TZ);
    expect(nextOccurrence("FREQ=WEEKLY;BYDAY=MO", start, "2026-12-01T00:00:00.000Z", TZ)).toBe(
      "2026-12-07T17:00:00.000Z",
    );
    expect(
      nextOccurrence("FREQ=DAILY;UNTIL=20261201T235959Z", start, "2026-12-05T00:00:00.000Z", TZ),
    ).toBeUndefined();
  });
});
