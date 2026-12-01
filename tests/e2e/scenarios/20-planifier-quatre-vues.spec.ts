import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import ICAL from "ical.js";
import { waitForReady } from "../helpers";
import { freshStart, openStudio } from "./steps";
import { calendarView, db, expectCalendarEntry, generateLiveKo, parisDay } from "./steps-v2";

test("20. Planifier une variante validée avec rappel, la retrouver dans les quatre vues, exporter le .ics", async ({
  page,
}) => {
  await freshStart(page);
  await openStudio(page, "live");
  await generateLiveKo(page);
  const card = page.getByRole("article", { name: /Variante 1/ });
  await card.getByRole("button", { name: "Valider", exact: true }).click();

  // Planifier : demain 18 h, rappel 1 h avant (préréglages).
  await page.getByRole("button", { name: "Planifier" }).first().click();
  const sheet = page.getByRole("dialog", { name: "Planifier" });
  await expect(sheet.getByLabel("Date")).toHaveValue(parisDay(1));
  await expect(sheet.getByLabel("Heure")).toHaveValue("18:00");
  await expect(sheet.getByRole("button", { name: "1 h avant" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await sheet.getByRole("button", { name: "Planifier", exact: true }).click();
  await expect(page.getByText("Planifié : demain 18 h.")).toBeVisible();
  const data = await db<{
    calendarItems: { id: string; title: string; status: string }[];
    reminders: { calendarItemId: string; offsetMinutes: number }[];
  }>(page);
  const item = data.calendarItems.find((i) => i.title.startsWith("KO / TKO"))!;
  expect(item.status).toBe("ready");
  expect(data.reminders).toEqual([
    expect.objectContaining({ calendarItemId: item.id, offsetMinutes: -60 }),
  ]);

  // Les quatre vues, après rechargement.
  await page.goto("/calendar");
  await waitForReady(page);
  for (const name of ["Jour", "Semaine", "Mois", "Agenda"]) {
    await calendarView(page, name);
    await page.getByRole("button", { name: "Aujourd'hui", exact: true }).click();
    await expectCalendarEntry(page, "KO / TKO");
  }

  // Export .ics de l'élément, avec son alarme.
  await page.getByTestId("calendar-entry").filter({ hasText: "KO / TKO" }).first().click();
  const download = page.waitForEvent("download");
  await page.getByRole("dialog").getByRole("button", { name: "Ajouter à mon calendrier" }).click();
  const file = await (await download).path();
  const vevent = new ICAL.Component(ICAL.parse(await readFile(file, "utf8"))).getFirstSubcomponent(
    "vevent",
  )!;
  expect(String(vevent.getFirstPropertyValue("uid"))).toBe(`${item.id}@hexagone-social-studio`);
  expect(String(vevent.getFirstPropertyValue("description"))).toContain("Karim Fictif");
  const alarm = vevent.getFirstSubcomponent("valarm")!;
  expect((alarm.getFirstPropertyValue("trigger") as ICAL.Duration).toSeconds()).toBe(-3600);
});
