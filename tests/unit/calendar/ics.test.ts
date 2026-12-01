import ICAL from "ical.js";
import { describe, expect, it } from "vitest";
import { buildIcs, googleCalendarUrl, icsFileName, icsUid } from "@/lib/calendar/ics";
import { buildReminders } from "@/lib/calendar/reminders";
import { excludeDay } from "@/lib/calendar/recurrence";
import { toUtcIso } from "@/lib/calendar/time";
import { id, item, NOW, TZ } from "./fixtures";

const parse = (ics: string) => new ICAL.Component(ICAL.parse(ics));

describe("export .ics", () => {
  it("s'importe sans erreur : UID stable, VALARM, texte du post, statut", () => {
    const post = item({
      title: "Présentation de Karim Fictif",
      finalText: "Karim Fictif entre dans la cage samedi. #HexagoneMMA",
      notes: "Visuel validé",
    });
    const reminders = buildReminders(post, [-60, -15], NOW, TZ, id);
    const result = buildIcs([post], reminders, TZ);
    if (!result.ok) throw new Error(result.error);
    const calendar = parse(result.ics);
    const [vevent] = calendar.getAllSubcomponents("vevent");
    expect(vevent!.getFirstPropertyValue("uid")).toBe(icsUid(post));
    expect(vevent!.getFirstPropertyValue("summary")).toBe("Présentation de Karim Fictif");
    expect(vevent!.getFirstPropertyValue("status")).toBe("CONFIRMED");
    expect(String(vevent!.getFirstPropertyValue("description"))).toContain("#HexagoneMMA");
    const event = new ICAL.Event(vevent!);
    expect(event.startDate.toJSDate().toISOString()).toBe("2026-12-04T17:00:00.000Z");
    const alarms = vevent!.getAllSubcomponents("valarm");
    expect(alarms).toHaveLength(2);
    // Déclencheurs relatifs, en secondes avant le début (-PT60M vaut -PT1H).
    expect(
      alarms.map((a) => (a.getFirstPropertyValue("trigger") as ICAL.Duration).toSeconds()),
    ).toEqual([-3600, -900]);
    expect(alarms[0]!.getFirstPropertyValue("action")).toBe("DISPLAY");
  });

  it("réexport après modification : même UID, séquence plus haute", () => {
    const post = item();
    const first = buildIcs([post], [], TZ);
    const second = buildIcs([{ ...post, updatedAt: "2026-12-02T10:00:00.000Z" }], [], TZ);
    if (!first.ok || !second.ok) throw new Error("export");
    const seq = (ics: string) =>
      Number(parse(ics).getFirstSubcomponent("vevent")!.getFirstPropertyValue("sequence"));
    expect(seq(second.ics)).toBeGreaterThan(seq(first.ics));
  });

  it("journée entière, série avec exception, éléments sans date ignorés", () => {
    const allDay = item({ scheduledAt: "2026-12-12", allDay: true });
    const series = item({
      scheduledAt: toUtcIso("2026-11-30", "18:00", TZ),
      rrule: excludeDay("FREQ=WEEKLY;BYDAY=MO", "2026-12-07"),
    });
    const idea = item({ scheduledAt: undefined, status: "idea" });
    const result = buildIcs([allDay, series, idea], [], TZ);
    if (!result.ok) throw new Error(result.error);
    expect(result.count).toBe(2);
    const [day, weekly] = parse(result.ics).getAllSubcomponents("vevent");
    expect(day!.getFirstPropertyValue("dtstart")!.toString()).toBe("2026-12-12");
    expect(String(weekly!.getFirstPropertyValue("rrule"))).toBe("FREQ=WEEKLY;BYDAY=MO");
    expect(weekly!.getFirstPropertyValue("dtstart")!.toString()).toBe("2026-11-30T18:00:00");
    expect(weekly!.getFirstPropertyValue("exdate")!.toString()).toBe("2026-12-07T18:00:00");
    expect(buildIcs([idea], [], TZ)).toEqual({
      ok: false,
      error: "Aucun élément daté à exporter.",
    });
  });

  it("lien Google Agenda pré-rempli, nom de fichier", () => {
    const url = new URL(googleCalendarUrl(item({ rrule: "FREQ=DAILY" }), TZ)!);
    expect(url.searchParams.get("dates")).toBe("20261204T180000/20261204T183000");
    expect(url.searchParams.get("ctz")).toBe(TZ);
    expect(url.searchParams.get("recur")).toBe("RRULE:FREQ=DAILY");
    expect(icsFileName("Semaine du 30 nov. 2026")).toBe("semaine-du-30-nov-2026.ics");
  });
});
