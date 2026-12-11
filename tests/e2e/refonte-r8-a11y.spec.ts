/**
 * Refonte R8 : accessibilité. Critère de `docs/refonte/PLAN.md` : zéro violation axe
 * « serious » ou « critical », sur tous les écrans, en Jour et en Nuit, sur téléphone
 * (390 px) et sur ordinateur (1 440 px), écrans remplis et fenêtres ouvertes.
 * Règles : jeu par défaut d'axe-core (WCAG 2.0 à 2.2 A et AA, bonnes pratiques).
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { idbPut, resetStorage, waitForReady } from "./helpers";
import { mainEventFixtures, parisDay } from "./scenarios/steps-v2";

const SIZES = {
  telephone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  ordinateur: { viewport: { width: 1440, height: 900 } },
} as const;

const ROUTES = [
  "/",
  "/library",
  "/calendar",
  "/ideas",
  "/fighters",
  "/events",
  "/hashtags",
  "/editorial",
  "/french",
  "/french/stats",
  "/french/training",
  "/french/rules",
  "/french/dictionary",
  "/french/settings",
  "/french/about",
  "/campaigns",
  "/history",
  "/validated",
  "/settings",
  "/settings/ai",
  "/settings/preferences",
  "/settings/data",
  "/settings/users",
  "/settings/news",
  "/plus",
];

/** Violations graves de la page dans son état actuel, une ligne par violation. */
async function serious(page: Page, screen: string): Promise<string[]> {
  // Fin des transitions de page et des fondus.
  await page.waitForTimeout(500);
  // `nextjs-portal` : indicateur du serveur de développement, absent en production.
  const { violations } = await new AxeBuilder({ page }).exclude("nextjs-portal").analyze();
  return violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map(
      (v) =>
        `${screen} · ${v.id} (${v.impact}) : ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
    );
}

/**
 * Palette par `Ctrl+K`. Le raccourci est branché à l'hydratation du shell, qui peut suivre de
 * peu le signal « base prête » : on réappuie tant que la palette n'est pas ouverte.
 */
async function openPalette(page: Page): Promise<void> {
  const palette = page.getByRole("dialog", { name: "Rechercher ou lancer une action" });
  await expect(async () => {
    if (!(await palette.isVisible())) await page.keyboard.press("Control+KeyK");
    await expect(palette).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
}

async function generateLive(page: Page): Promise<void> {
  await page.goto("/studio?mode=live");
  await waitForReady(page);
  await page.getByRole("button", { name: /KO \/ TKO/ }).click();
  await page.keyboard.type("Karim Fictif");
  await page.keyboard.press("Tab");
  await page.keyboard.type("Tom Essai");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /GÉNÉRER LES WORDINGS/ }).click();
  await expect(page.getByRole("article", { name: /Variante 1/ })).toBeVisible();
}

for (const [size, device] of Object.entries(SIZES)) {
  for (const theme of ["light", "dark"] as const) {
    test(`axe : aucune violation grave, ${size}, thème ${theme === "light" ? "Jour" : "Nuit"}`, async ({
      browser,
    }) => {
      test.setTimeout(300_000);
      await resetStorage();
      const context = await browser.newContext({ ...device, colorScheme: theme });
      await context.addInitScript((t) => localStorage.setItem("hex-theme", t), theme);
      const page = await context.newPage();
      const found: string[] = [];
      const check = async (screen: string) => found.push(...(await serious(page, screen)));

      await page.goto("/");
      await waitForReady(page);
      const fixtures = mainEventFixtures(parisDay(12), parisDay(11));
      await idbPut(page, "fighters", fixtures.fighters);
      await idbPut(page, "events", fixtures.events);

      for (const route of ROUTES) {
        await page.goto(route);
        await waitForReady(page);
        await check(route);
      }

      // Studio : variantes, menu « Plus d'actions », puis une variante validée.
      await generateLive(page);
      await check("/studio, variantes");
      const card = page.getByRole("article", { name: /Variante 1/ });
      await card.getByRole("button", { name: "Plus d'actions" }).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await check("/studio, menu Plus d'actions");
      await page.keyboard.press("Escape");
      await card.getByRole("button", { name: "Valider", exact: true }).click();
      for (const route of ["/history", "/validated"]) {
        await page.goto(route);
        await waitForReady(page);
        await check(`${route}, rempli`);
      }

      // DAILY & MEDIA : autre couleur d'accent.
      for (const route of ["/studio?mode=daily", "/"]) {
        await page.goto(route);
        await waitForReady(page);
        await expect(page.locator("html")).toHaveAttribute("data-mode", "daily");
        await check(`${route}, DAILY`);
      }

      // Bibliothèque avec les exemples, menu Importer.
      await page.goto("/library");
      await waitForReady(page);
      const demos = page.getByRole("button", { name: "Afficher les exemples fictifs" });
      if (await demos.isVisible()) await demos.click();
      await check("/library, exemples");
      await page.getByRole("button", { name: "Importer" }).first().click();
      await check("/library, menu Importer");
      await page.keyboard.press("Escape");

      // Calendrier : les quatre vues et la fenêtre de création.
      await page.goto("/calendar");
      await waitForReady(page);
      for (const view of ["Jour", "Semaine", "Mois", "Agenda"]) {
        const radio = page.getByRole("radio", { name: view, exact: true });
        if (!(await radio.isVisible())) continue;
        await radio.click();
        await check(`/calendar, ${view}`);
      }
      await page.getByRole("button", { name: "Nouvel élément" }).first().click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await check("/calendar, nouvel élément");
      await page.keyboard.press("Escape");

      // Campagne : création puis frise.
      await page.goto(`/campaigns/new?source=fight:${fixtures.events[0]!.id}:0`);
      await waitForReady(page);
      await check("/campaigns/new");
      await page.getByRole("button", { name: "Valider le storyline et préparer le plan" }).click();
      await expect(page).toHaveURL(/\/campaigns\/view/);
      await page.reload();
      await waitForReady(page);
      await check("/campaigns/view");

      // Fenêtres : palette, profil, confirmation de réinitialisation.
      await page.goto("/");
      await waitForReady(page);
      await openPalette(page);
      await page.keyboard.type("dup");
      await check("palette");
      await page.keyboard.press("Escape");
      await page.goto("/settings/users");
      await waitForReady(page);
      await page.getByRole("button", { name: "Nouveau profil" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await check("/settings/users, nouveau profil");
      await page.keyboard.press("Escape");
      await page.goto("/settings/data");
      await waitForReady(page);
      await page.getByRole("button", { name: "Réinitialiser l'application…" }).click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
      await check("/settings/data, confirmation");
      await page.keyboard.press("Escape");

      if (size === "telephone") {
        await page.goto("/");
        await waitForReady(page);
        await page.getByRole("banner").getByRole("button", { name: "Plus d'actions" }).click();
        await expect(page.getByRole("menu")).toBeVisible();
        await check("menu ⋯");
        await page.keyboard.press("Escape");
      }

      await context.close();
      expect(found, found.join("\n")).toEqual([]);
    });
  }
}
