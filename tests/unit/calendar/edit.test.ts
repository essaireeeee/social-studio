import { describe, expect, it } from "vitest";
import { editItem, removeItem } from "@/lib/calendar/edit";
import { occurrences, parseRecurrence } from "@/lib/calendar/recurrence";
import { toUtcIso, zonedParts } from "@/lib/calendar/time";
import { id, item, NOW, TZ } from "./fixtures";

const series = () =>
  item({
    title: "Récap du lundi",
    scheduledAt: toUtcIso("2026-11-30", "18:00", TZ),
    rrule: "FREQ=WEEKLY;BYDAY=MO",
  });
const days = (i: { rrule?: string; scheduledAt?: string }) =>
  occurrences(i.rrule!, i.scheduledAt!, "2026-11-30", "2026-12-31", TZ).map((o) => o.day);

describe("modifier une occurrence", () => {
  it("cette occurrence : détachée de la série, à sa nouvelle date", () => {
    const s = series();
    const occurrenceIso = toUtcIso("2026-12-07", "18:00", TZ);
    const moved = toUtcIso("2026-12-08", "12:00", TZ);
    const result = editItem(
      s,
      { scheduledAt: moved, title: "Récap spécial" },
      {
        scope: "this",
        occurrence: "2026-12-07",
        occurrenceIso,
        now: NOW,
        timeZone: TZ,
        makeId: id,
      },
    );
    expect(days(result.updated[0]!)).toEqual([
      "2026-11-30",
      "2026-12-14",
      "2026-12-21",
      "2026-12-28",
    ]);
    expect(result.created[0]).toMatchObject({
      scheduledAt: moved,
      title: "Récap spécial",
      rrule: undefined,
    });
    expect(result.created[0]!.id).not.toBe(s.id);
  });

  it("toutes les suivantes : la série s'arrête, une nouvelle commence", () => {
    const s = series();
    const result = editItem(
      s,
      { title: "Récap v2" },
      {
        scope: "following",
        occurrence: "2026-12-14",
        occurrenceIso: toUtcIso("2026-12-14", "18:00", TZ),
        now: NOW,
        timeZone: TZ,
        makeId: id,
      },
    );
    expect(days(result.updated[0]!)).toEqual(["2026-11-30", "2026-12-07"]);
    const next = result.created[0]!;
    expect(next.title).toBe("Récap v2");
    expect(parseRecurrence(next.rrule!).rule).toBe("FREQ=WEEKLY;BYDAY=MO");
    expect(days(next)).toEqual(["2026-12-14", "2026-12-21", "2026-12-28"]);
  });

  it("toute la série : un déplacement d'occurrence décale tout le rythme", () => {
    const s = series();
    const result = editItem(
      s,
      { scheduledAt: toUtcIso("2026-12-08", "19:00", TZ) },
      {
        scope: "all",
        occurrence: "2026-12-07",
        occurrenceIso: toUtcIso("2026-12-07", "18:00", TZ),
        now: NOW,
        timeZone: TZ,
        makeId: id,
      },
    );
    expect(zonedParts(result.updated[0]!.scheduledAt!, TZ)).toEqual({
      day: "2026-12-01",
      time: "19:00",
    });
    expect(result.created).toHaveLength(0);
  });

  it("supprimer : une occurrence, les suivantes, ou tout", () => {
    const s = series();
    const opts = { now: NOW, timeZone: TZ };
    expect(
      days(removeItem(s, { ...opts, scope: "this", occurrence: "2026-12-07" }).updated[0]!),
    ).not.toContain("2026-12-07");
    expect(
      days(removeItem(s, { ...opts, scope: "following", occurrence: "2026-12-14" }).updated[0]!),
    ).toEqual(["2026-11-30", "2026-12-07"]);
    expect(
      removeItem(s, { ...opts, scope: "following", occurrence: "2026-11-30" }).deleted,
    ).toEqual([s.id]);
    expect(removeItem(item(), { ...opts, scope: "this" }).deleted).toHaveLength(1);
  });
});
