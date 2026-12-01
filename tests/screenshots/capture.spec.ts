/**
 * Captures des écrans principaux : iPhone (390 × 844, densité 2) et desktop (1440 × 900),
 * thèmes Jour et Nuit, modes LIVE SHOW et DAILY & MEDIA. Fichiers : tests/screenshots/*.png.
 * Écrans ajoutés en V2-6 (Atelier Français, Calendrier, Campagne, Idées) : thèmes Jour et Nuit,
 * iPhone et desktop, mode LIVE SHOW (le mode ne change que la couleur d'accent).
 */
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { idbPut, resetStorage, waitForReady } from "../e2e/helpers";
import { mainEventFixtures, parisDay } from "../e2e/scenarios/steps-v2";

const SIZES = {
  iphone: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
} as const;
const THEMES = ["light", "dark"] as const;
const MODES = ["live", "daily"] as const;
const OUT = path.join(process.cwd(), "tests/screenshots");

async function settle(page: Page) {
  await waitForReady(page);
  // Transitions de page et fondus terminés.
  await page.waitForTimeout(600);
}

async function studio(page: Page, mode: (typeof MODES)[number]) {
  await page.goto(`/studio?mode=${mode}`);
  await waitForReady(page);
  await expect(page.locator("html")).toHaveAttribute("data-mode", mode);
  await expect(page.getByRole("button", { name: /GÉNÉRER LES WORDINGS/ })).toBeVisible();
  if (mode === "live") {
    await page.getByRole("button", { name: /KO \/ TKO/ }).click();
    await page.keyboard.type("Karim Fictif");
    await page.keyboard.press("Tab");
    await page.keyboard.type("Tom Essai");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /GÉNÉRER LES WORDINGS/ }).click();
    await expect(page.getByRole("article", { name: /Variante 1/ })).toBeVisible();
  }
}

for (const [size, device] of Object.entries(SIZES)) {
  for (const theme of THEMES) {
    for (const mode of MODES) {
      test(`${size} · ${theme} · ${mode}`, async ({ browser }) => {
        await resetStorage();
        const context = await browser.newContext({ ...device, colorScheme: theme });
        await context.addInitScript(
          ([t, m]) => {
            localStorage.setItem("hex-theme", t);
            localStorage.setItem("hex-mode", m);
          },
          [theme, mode],
        );
        const page = await context.newPage();
        const shot = (screen: string) =>
          page.screenshot({ path: path.join(OUT, `${screen}-${size}-${theme}-${mode}.png`) });

        await page.goto("/");
        await settle(page);
        await shot("accueil");

        await studio(page, mode);
        await settle(page);
        await shot("studio");

        await page.goto("/library");
        await settle(page);
        const demos = page.getByRole("button", { name: "Afficher les exemples fictifs" });
        if (await demos.isVisible()) await demos.click();
        await page.waitForTimeout(300);
        await shot("bibliotheque");

        await page.goto("/settings");
        await settle(page);
        await shot("parametres");
        await context.close();
      });
    }
  }
}

/** Publications réelles : un post sur Jean Dupont il y a 40 jours, un autre il y a 3 jours. */
function wordings() {
  const noon = (offset: number) => `${parisDay(offset)}T11:00:00.000Z`;
  return [1, 2].map((n) => ({
    id: `cccccccc-0000-4000-8000-${String(n).padStart(12, "0")}`,
    text: `Publication réelle ${n}.`,
    textNormalized: `publication reelle ${n}.`,
    contentHash: String(n).padStart(64, "0"),
    mode: "daily",
    categoryId: n === 1 ? "daily_fighter_intro" : "daily_sport_news",
    platform: "instagram",
    fighterIds: [
      n === 1 ? "aaaaaaaa-0000-4000-8000-000000000001" : "aaaaaaaa-0000-4000-8000-000000000002",
    ],
    hashtags: [],
    emojis: [],
    tags: [],
    status: "published",
    source: "manual",
    isDemo: false,
    isReference: true,
    date: noon(n === 1 ? -40 : -3),
    createdAt: noon(-60),
    updatedAt: noon(-60),
  }));
}

for (const [size, device] of Object.entries(SIZES)) {
  for (const theme of THEMES) {
    test(`V2 · ${size} · ${theme}`, async ({ browser }) => {
      await resetStorage();
      const context = await browser.newContext({ ...device, colorScheme: theme });
      await context.addInitScript((t) => localStorage.setItem("hex-theme", t), theme);
      const page = await context.newPage();
      const shot = (screen: string) =>
        page.screenshot({ path: path.join(OUT, `${screen}-${size}-${theme}-live.png`) });

      await page.goto("/");
      await waitForReady(page);
      const fixtures = mainEventFixtures(parisDay(12), parisDay(11));
      await idbPut(page, "fighters", fixtures.fighters);
      await idbPut(page, "events", fixtures.events);
      await idbPut(page, "wordings", wordings());

      await page.goto("/french");
      await settle(page);
      await page
        .getByRole("textbox", { name: "Texte à vérifier" })
        .fill("Il a gagner son combat. La ceinture qu'il a obtenu brille. On a jamais vu ça.");
      await page.waitForTimeout(400);
      await shot("atelier");

      await page.goto("/ideas");
      await settle(page);
      await expect(page.getByTestId("ideas-status")).toHaveText(/^Mis à jour à/);
      await shot("idees");

      await page.goto(`/campaigns/new?source=fight:${fixtures.events[0]!.id}:0`);
      await waitForReady(page);
      await page.getByLabel("Tagline, fil rouge (facultatif)").fill("Une seule ceinture.");
      await page.getByRole("button", { name: "Valider le storyline et préparer le plan" }).click();
      await expect(page).toHaveURL(/\/campaigns\/view/);
      // Rechargée : la bannière de confirmation ne masque pas l'en-tête.
      await page.reload();
      await settle(page);
      await shot("campagne");
      await page.getByRole("button", { name: /Tout ajouter au calendrier/ }).click();
      await page.waitForTimeout(500);

      await page.goto("/calendar");
      await settle(page);
      await page.getByRole("radio", { name: "Agenda", exact: true }).click();
      await page.waitForTimeout(300);
      await shot("calendrier");

      await context.close();
    });
  }
}
