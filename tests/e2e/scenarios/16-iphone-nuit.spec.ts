import { expect, test } from "@playwright/test";
import { resetStorage, waitForReady } from "../helpers";

test("16. Parcours complet sur iPhone 390 × 844 en thème nuit : Accueil → Studio LIVE KO → Générer → Copier", async ({
  browser,
}) => {
  await resetStorage();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
  });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const page = await context.newPage();

  // Accueil, thème nuit (réglage du système), tab bar.
  await page.goto("/");
  await waitForReady(page);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
    "rgb(0, 0, 0)",
  );
  await expect(page.getByRole("navigation", { name: "Onglets" })).toBeVisible();

  // Studio LIVE SHOW, catégorie KO / TKO. Chronomètre : post de KO en moins de 30 s (section 12).
  const start = Date.now();
  await page
    .getByRole("link", { name: /LIVE SHOW/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/studio/);
  await expect(page.locator("html")).toHaveAttribute("data-mode", "live");
  await page.getByRole("button", { name: /KO \/ TKO/ }).click();
  await page.getByRole("combobox", { name: /Vainqueur/ }).fill("Karim Fictif");
  await page.getByRole("combobox", { name: /Perdant/ }).fill("Tom Essai");
  await page.getByRole("combobox", { name: /Perdant/ }).press("Escape");

  // Générer : l'onglet Résultats s'ouvre sur les trois variantes, sans faute.
  await page.getByRole("button", { name: /GÉNÉRER LES WORDINGS/ }).click();
  const tabs = page.getByRole("tablist", { name: "Étapes du Studio" });
  await expect(tabs.getByRole("tab", { name: "2. Résultats" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  const card = page.getByRole("article", { name: /Variante 1/ });
  await expect(card.getByTestId("french-badge")).toHaveText(/Français : 0 faute/);

  // Copier : le texte arrive dans le presse-papiers.
  await card.getByRole("button", { name: "Copier" }).click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("Karim Fictif");
  expect(copied).toContain("Tom Essai");
  expect(Date.now() - start).toBeLessThan(30_000);

  // Toujours en nuit, aucun défilement horizontal.
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await context.close();
});
