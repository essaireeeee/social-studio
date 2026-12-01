import { expect, test } from "@playwright/test";
import { waitForReady } from "../helpers";
import { freshStart } from "./steps";
import { calendarView, db, dayPlus, parisDay } from "./steps-v2";

test("21. Déplacer un post par glisser-déposer puis annuler", async ({ page }) => {
  await freshStart(page);
  await page.goto("/calendar");
  await waitForReady(page);
  const day = parisDay(1);
  await page.getByRole("button", { name: "Nouvel élément" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Titre").fill("Billetterie ouverte");
  await dialog.getByLabel("Date").fill(day);
  await dialog.getByLabel("Heure").fill("18:00");
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(dialog).toBeHidden();
  const before = (await db<{ calendarItems: { scheduledAt: string }[] }>(page)).calendarItems[0]!
    .scheduledAt;

  await calendarView(page, "Mois");
  if (day.slice(0, 7) !== parisDay(0).slice(0, 7))
    await page.getByRole("button", { name: "Période suivante" }).click();
  const entry = page
    .getByRole("grid", { name: "Mois" })
    .getByTestId("calendar-entry")
    .filter({ hasText: "Billetterie ouverte" });
  await expect(entry).toHaveAttribute("data-entry-day", day);

  // Glisser à la souris une semaine plus loin.
  const target = dayPlus(day, 7);
  const from = (await entry.boundingBox())!;
  const to = (await page.locator(`[data-day="${target}"]`).boundingBox())!;
  await page.mouse.move(from.x + 10, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + 30, from.y + 20, { steps: 5 });
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByText(/^Déplacé au /)).toBeVisible();
  await expect(entry).toHaveAttribute("data-entry-day", target);

  // Annuler : retour au jour et à l'heure d'origine, en base aussi.
  await page.getByRole("button", { name: "Annuler" }).first().click();
  await expect(entry).toHaveAttribute("data-entry-day", day);
  await expect
    .poll(async () => (await db<{ calendarItems: { scheduledAt: string }[] }>(page)).calendarItems)
    .toEqual([expect.objectContaining({ scheduledAt: before })]);
});
