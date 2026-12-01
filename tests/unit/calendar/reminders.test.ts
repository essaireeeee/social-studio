import { describe, expect, it } from "vitest";
import {
  buildReminders,
  dismiss,
  EVE_AT_18,
  isDue,
  isPending,
  presetOffset,
  reminderLabel,
  rescheduleReminders,
  snooze,
} from "@/lib/calendar/reminders";
import { toUtcIso } from "@/lib/calendar/time";
import { id, item, NOW, TZ } from "./fixtures";

describe("rappels", () => {
  it("préréglages : à l'heure, 15 min, 1 h, la veille 18 h", () => {
    const at = toUtcIso("2026-12-04", "18:00", TZ);
    expect(presetOffset("-60", at, TZ)).toBe(-60);
    expect(presetOffset(EVE_AT_18, at, TZ)).toBe(-(18 * 60 + 6 * 60));
    expect(reminderLabel(-60, at, TZ)).toBe("1 h avant");
    expect(reminderLabel(-15, at, TZ)).toBe("15 min avant");
    expect(reminderLabel(0, at, TZ)).toBe("À l'heure");
    expect(reminderLabel(presetOffset(EVE_AT_18, at, TZ), at, TZ)).toBe("La veille 18 h");
    expect(reminderLabel(-2880, at, TZ)).toBe("2 j avant");
  });

  it("1 h avant un post de 18 h : 17 h à Paris, y compris au changement d'heure", () => {
    const post = item({ scheduledAt: toUtcIso("2026-10-25", "18:00", TZ) });
    const [reminder] = buildReminders(post, [-60], new Date("2026-10-20T00:00:00Z"), TZ, id);
    expect(reminder!.fireAt).toBe(toUtcIso("2026-10-25", "17:00", TZ));
    const eve = buildReminders(
      post,
      [presetOffset(EVE_AT_18, post.scheduledAt!, TZ)],
      new Date("2026-10-20T00:00:00Z"),
      TZ,
      id,
    );
    expect(eve[0]!.fireAt).toBe(toUtcIso("2026-10-24", "18:00", TZ));
  });

  it("un rappel déjà passé à sa création n'est pas créé", () => {
    expect(
      buildReminders(item({ scheduledAt: "2026-12-03T09:30:00.000Z" }), [-60], NOW, TZ, id),
    ).toEqual([]);
  });

  it("échu, affiché, vu, reporté", () => {
    const post = item();
    const [reminder] = buildReminders(post, [-60], NOW, TZ, id);
    expect(isDue(reminder!, NOW)).toBe(false);
    const later = new Date(reminder!.fireAt);
    expect(isDue(reminder!, later)).toBe(true);
    const fired = { ...reminder!, firedAt: later.toISOString() };
    expect(isDue(fired, later)).toBe(false);
    expect(isPending(fired)).toBe(true);
    const snoozed = snooze(fired, later, 10);
    expect(isDue(snoozed, later)).toBe(false);
    expect(isDue(snoozed, new Date(later.getTime() + 10 * 60_000))).toBe(true);
    const seen = dismiss(fired, post, later, TZ);
    expect(isPending(seen)).toBe(false);
    expect(seen.dismissedAt).toBe(later.toISOString());
  });

  it("série : « Vu » arme le rappel de l'occurrence suivante", () => {
    const series = item({
      scheduledAt: toUtcIso("2026-11-30", "18:00", TZ),
      rrule: "FREQ=WEEKLY;BYDAY=MO",
    });
    const [reminder] = buildReminders(series, [-60], NOW, TZ, id);
    expect(reminder!.fireAt).toBe(toUtcIso("2026-12-07", "17:00", TZ));
    const firedAt = new Date(reminder!.fireAt);
    const next = dismiss({ ...reminder!, firedAt: firedAt.toISOString() }, series, firedAt, TZ);
    expect(next.fireAt).toBe(toUtcIso("2026-12-14", "17:00", TZ));
    expect(next.firedAt).toBeUndefined();
    expect(next.dismissedAt).toBeUndefined();
  });

  it("déplacer le post recalcule les rappels", () => {
    const post = item();
    const reminders = buildReminders(post, [-60, -15], NOW, TZ, id);
    const moved = { ...post, scheduledAt: toUtcIso("2026-12-05", "20:00", TZ) };
    const updated = rescheduleReminders(
      reminders.map((r) => ({ ...r, firedAt: NOW.toISOString() })),
      moved,
      NOW,
      TZ,
    );
    expect(updated.map((r) => r.fireAt)).toEqual([
      toUtcIso("2026-12-05", "19:00", TZ),
      toUtcIso("2026-12-05", "19:45", TZ),
    ]);
    expect(updated.every((r) => !r.firedAt)).toBe(true);
  });
});
