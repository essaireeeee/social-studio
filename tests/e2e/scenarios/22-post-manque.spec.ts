import { expect, test } from "@playwright/test";
import { idbPut, waitForReady } from "../helpers";
import { freshStart } from "./steps";
import { db } from "./steps-v2";

test("22. Post planifié passé non publié : passage en « manqué » et bannière", async ({ page }) => {
  await freshStart(page);
  await page.goto("/calendar");
  await waitForReady(page);
  const past = new Date(Date.now() - 2 * 86_400_000).toISOString();
  await idbPut(page, "calendarItems", [
    {
      id: "33333333-3333-4333-8333-333333333333",
      type: "post",
      status: "ready",
      title: "Annonce de la carte",
      scheduledAt: past,
      allDay: false,
      platforms: ["instagram"],
      mode: "daily",
      categoryId: "daily_fight_announce",
      finalText: "La carte complète arrive. Rendez-vous samedi.",
      fighterIds: [],
      createdAt: past,
      updatedAt: past,
    },
  ]);
  await page.reload();
  await waitForReady(page);

  // Le planificateur passe le post en « manqué » ; la bannière le signale.
  await expect
    .poll(async () => (await db<{ calendarItems: { status: string }[] }>(page)).calendarItems[0])
    .toMatchObject({ status: "missed" });
  await expect(
    page.getByText("1 post prévu n'a pas été marqué comme publié").first(),
  ).toBeVisible();
  const missed = page.getByTestId("missed-item").filter({ hasText: "Annonce de la carte" });
  await expect(missed).toBeVisible();

  // Le CM déclare l'avoir publié : la bannière disparaît, la publication entre en bibliothèque.
  await missed.getByRole("button", { name: "Publié" }).click();
  const dialog = page.getByRole("dialog", { name: "Marquer comme publié ?" });
  await dialog.getByRole("button", { name: "Marquer comme publié" }).click();
  await expect(page.getByTestId("missed-item")).toHaveCount(0);
  await expect
    .poll(async () => (await db<{ calendarItems: { status: string }[] }>(page)).calendarItems[0])
    .toMatchObject({ status: "published" });
});
