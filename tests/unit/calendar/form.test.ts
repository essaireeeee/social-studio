import { describe, expect, it } from "vitest";
import { itemForm, itemFormErrors, itemFromForm, reminderOffsets } from "@/lib/calendar/form";
import { buildReminders, EVE_AT_18 } from "@/lib/calendar/reminders";
import { draftFromItem, linkLabel } from "@/lib/calendar/studio-link";
import { toUtcIso } from "@/lib/calendar/time";
import { CalendarItemSchema } from "@/types/v2";
import { id, item, NOW, TZ } from "./fixtures";

describe("formulaire d'élément", () => {
  it("création : valeurs par défaut, erreurs, conversion", () => {
    const values = itemForm(undefined, { day: "2026-12-04" }, [], TZ);
    expect(itemFormErrors(values)).toEqual({ title: "Titre requis." });
    const filled = {
      ...values,
      title: "Récap du lundi",
      status: "draft" as const,
      recurrence: { kind: "weekly" as const, days: [0] },
    };
    expect(itemFormErrors(filled)).toEqual({});
    const created = itemFromForm(filled, undefined, { now: NOW, timeZone: TZ, id: id() });
    expect(CalendarItemSchema.parse(created)).toMatchObject({
      type: "post",
      scheduledAt: toUtcIso("2026-12-04", "18:00", TZ),
      rrule: "FREQ=WEEKLY;BYDAY=MO",
      platforms: ["instagram"],
    });
    expect(reminderOffsets(filled, TZ)).toEqual([-60]);
  });

  it("rappel simple, journée entière, « À confirmer » sans date", () => {
    const reminder = itemForm(undefined, { day: "2026-12-04", kind: "reminder" }, [], TZ);
    const created = itemFromForm(
      { ...reminder, title: "Relancer la salle", allDay: true },
      undefined,
      {
        now: NOW,
        timeZone: TZ,
        id: id(),
      },
    );
    expect(created).toMatchObject({
      type: "reminder",
      allDay: true,
      scheduledAt: "2026-12-04",
      platforms: [],
    });
    const pending = { ...reminder, title: "Pesée", status: "to_confirm" as const };
    expect(
      itemFromForm(pending, undefined, { now: NOW, timeZone: TZ, id: id() }).scheduledAt,
    ).toBeUndefined();
    expect(reminderOffsets(pending, TZ)).toEqual([]);
    expect(itemFormErrors({ ...pending, recurrence: { kind: "daily" } }).recurrence).toMatch(
      /À confirmer/,
    );
  });

  it("modification : relit les rappels, garde le texte et les champs cachés", () => {
    const post = item({
      finalText: "Texte validé",
      generationId: id(),
      categoryId: "live_ko",
      fighterIds: [id()],
    });
    const reminders = buildReminders(post, [-60, -(18 * 60 + 360), -90], NOW, TZ, id);
    const values = itemForm(post, { day: "2026-12-01" }, reminders, TZ);
    expect(values.reminders.sort()).toEqual(["-60", EVE_AT_18].sort());
    expect(values.customReminder).toBe("90");
    const edited = itemFromForm({ ...values, title: "Nouveau titre", time: "19:00" }, post, {
      now: NOW,
      timeZone: TZ,
      id: id(),
    });
    expect(edited).toMatchObject({
      id: post.id,
      title: "Nouveau titre",
      finalText: "Texte validé",
      generationId: post.generationId,
      categoryId: "live_ko",
      fighterIds: post.fighterIds,
      scheduledAt: toUtcIso("2026-12-04", "19:00", TZ),
    });
    expect(itemFormErrors({ ...values, customReminder: "abc" }).customReminder).toBeDefined();
  });

  it("lien avec le Studio", () => {
    const post = item({
      title: "Présentation de Karim Fictif",
      briefDraft: {
        mode: "daily",
        categoryId: "daily_presentation",
        fields: { fighter: "Karim Fictif" },
      },
    });
    expect(draftFromItem(post)).toMatchObject({
      categoryId: "daily_presentation",
      platform: "instagram",
      fields: { fighter: "Karim Fictif" },
    });
    expect(linkLabel(post, "2026-12-03", TZ)).toBe("Présentation de Karim Fictif, demain 18 h");
  });
});
