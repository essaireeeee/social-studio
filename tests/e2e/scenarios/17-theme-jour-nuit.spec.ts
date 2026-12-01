import { expect, test } from "@playwright/test";
import { waitForReady } from "../helpers";
import { freshStart } from "./steps";

test("17. Bascule jour / nuit / automatique, persistance après rechargement", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await freshStart(page);
  await page.goto("/settings/preferences");
  await waitForReady(page);
  const html = page.locator("html");
  const theme = page.getByRole("radiogroup", { name: "Thème" });
  const choose = (name: string) => theme.getByRole("radio", { name }).click();
  const reload = async () => {
    await page.reload();
    await waitForReady(page);
  };

  // Automatique par défaut : le système est en clair.
  await expect(theme.getByRole("radio", { name: "Automatique" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(html).toHaveAttribute("data-theme", "light");

  // Nuit, gardée après rechargement.
  await choose("Nuit");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(theme.getByRole("radio", { name: "Nuit" })).toHaveAttribute("aria-checked", "true");

  // Jour : le choix manuel l'emporte sur le système, même passé en sombre.
  await choose("Jour");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html).toHaveAttribute("data-theme", "light");
  await reload();
  await expect(html).toHaveAttribute("data-theme", "light");

  // Automatique : le système reprend la main, et le suit en direct.
  await choose("Automatique");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(html).toHaveAttribute("data-theme", "light");

  // Bouton rapide de la barre de navigation.
  await page.getByRole("button", { name: "Passer en thème Nuit" }).click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.goto("/");
  await waitForReady(page);
  await expect(html).toHaveAttribute("data-theme", "dark");
});
