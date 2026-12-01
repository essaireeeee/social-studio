import ICAL from "ical.js";
import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/calendar/ics/route";
import { buildReminders } from "@/lib/calendar/reminders";
import { id, item, NOW, TZ } from "./fixtures";

const call = (body: unknown) =>
  POST(
    new Request("http://localhost/api/calendar/ics", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  );

describe("/api/calendar/ics", () => {
  it("renvoie un fichier .ics lisible, avec ses alarmes", async () => {
    const post = item();
    const response = await call({
      items: [post],
      reminders: buildReminders(post, [-60], NOW, TZ, id),
      timeZone: TZ,
      label: "Présentation de Karim",
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/calendar");
    expect(response.headers.get("Content-Disposition")).toContain(
      'filename="presentation-de-karim.ics"',
    );
    const calendar = new ICAL.Component(ICAL.parse(await response.text()));
    expect(calendar.getFirstSubcomponent("vevent")!.getAllSubcomponents("valarm")).toHaveLength(1);
  });

  it("refuse une sélection invalide ou un fuseau inconnu", async () => {
    expect((await call({ items: [], timeZone: TZ })).status).toBe(400);
    expect((await call({ items: [item()], timeZone: "Mars/Olympus" })).status).toBe(400);
    expect(
      (await call({ items: [item({ scheduledAt: undefined, status: "idea" })], timeZone: TZ }))
        .status,
    ).toBe(422);
  });
});
