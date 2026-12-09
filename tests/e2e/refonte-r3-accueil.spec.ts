/**
 * Refonte R3 : Accueil sur le modèle `dashboard-01`. Critère du lot : aucun chiffre qui ne
 * vienne de la base, pas de graphique d'engagement sans relevés du CM (8 publications mesurées
 * au moins). Données écrites dans IndexedDB, vues après rechargement.
 */
import { expect, test, type Page } from "@playwright/test";
import { idbPut, resetStorage, waitForReady } from "./helpers";

test.beforeEach(async () => {
  await resetStorage();
});

const DAY = 86_400_000;
const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * DAY).toISOString();
const id = (prefix: string, n: number) => `${prefix}-0000-4000-8000-${String(n).padStart(12, "0")}`;

function wording(n: number, mode: "live" | "daily") {
  const text = `Publication mesurée numéro ${n}.`;
  return {
    id: id("dddddddd", n),
    text,
    textNormalized: text.toLowerCase(),
    contentHash: String(n).padStart(64, "0"),
    mode,
    categoryId: mode === "live" ? "live_ko" : "daily_sport_news",
    platform: "instagram",
    fighterIds: [],
    hashtags: [],
    emojis: [],
    tags: [],
    status: "published",
    source: "manual",
    isDemo: false,
    isReference: false,
    date: iso(-30 + n),
    createdAt: iso(-30 + n),
    updatedAt: iso(-30 + n),
  };
}

const likes = (n: number, value: number) => ({
  id: id("eeeeeeee", n),
  wordingId: id("dddddddd", n),
  recordedAt: iso(-1),
  likes: value,
  origin: "manual",
});

function generation(n: number, status: string) {
  return {
    id: id("ffffffff", n),
    createdAt: iso(-1),
    updatedAt: iso(-1),
    brief: {
      mode: "live",
      categoryId: "live_ko",
      platform: "instagram",
      fields: {},
      hashtagIds: [],
    },
    engine: "native",
    referenceIds: [],
    variants: [
      {
        id: id("abababab", n),
        kind: "punchy",
        selected: true,
        revisions: [
          { id: id("cdcdcdcd", n), text: `Texte ${n}.`, createdAt: iso(-1), origin: "native" },
        ],
      },
    ],
    status,
  };
}

const figure = (page: Page, label: string) =>
  page.getByRole("region", { name: "Chiffres du jour" }).getByRole("link", { name: label });

test("Accueil : chiffres de la base, graphique d'engagement absent sans relevés", async ({
  page,
}) => {
  await page.goto("/");
  await waitForReady(page);
  const engagement = page.getByRole("region", { name: "Engagement des publications" });

  // Base neuve (exemples fictifs seulement) : tout est à zéro, aucun graphique.
  await expect(figure(page, "À valider")).toContainText(/À valider\s*0/);
  await expect(figure(page, "Prévu aujourd'hui")).toContainText(/Prévu aujourd'hui\s*0/);
  await expect(figure(page, "Campagnes en cours")).toContainText(/Campagnes en cours\s*0/);
  await expect(figure(page, "Idées du jour")).toContainText("Aucune donnée réelle");
  await expect(engagement).toHaveCount(0);

  // Deux générations à valider sur trois, sept publications mesurées : pas encore de graphique.
  await idbPut(page, "generations", [
    generation(1, "draft"),
    generation(2, "editing"),
    generation(3, "validated"),
  ]);
  const posts = Array.from({ length: 8 }, (_, i) => wording(i + 1, i % 2 ? "daily" : "live"));
  await idbPut(page, "wordings", posts);
  await idbPut(
    page,
    "engagement",
    posts.slice(0, 7).map((_, i) => likes(i + 1, 100 * (i + 1))),
  );
  await page.reload();
  await waitForReady(page);
  await expect(figure(page, "À valider")).toContainText(/À valider\s*2/);
  await expect(page.getByRole("region", { name: "Dernières générations" })).toContainText(
    "Brouillon",
  );
  await expect(engagement).toHaveCount(0);

  // Huitième relevé : le graphique apparaît, ses valeurs sont celles des relevés.
  await idbPut(page, "engagement", [likes(8, 1240)]);
  await page.reload();
  await waitForReady(page);
  await expect(engagement).toBeVisible();
  await expect(engagement).toContainText("J'aime des 8 dernières publications mesurées");
  await expect(engagement.getByRole("list", { name: "Légende" })).toContainText(
    /LIVE SHOW\s*DAILY & MEDIA/,
  );
  await expect(engagement.locator(".recharts-bar-rectangle")).toHaveCount(8);
  await engagement.getByText("Données du graphique").click();
  const rows = engagement.getByRole("row");
  await expect(rows).toHaveCount(9);
  // Le plus récent en tête : 1 240 J'aime, publication DAILY & MEDIA.
  await expect(rows.nth(1)).toContainText(/DAILY & MEDIA.*1\s240/);
  await expect(rows.nth(8)).toContainText(/LIVE SHOW.*100/);
});

test("Accueil : raccourcis du Studio et action principale, sans bouton flottant", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto("/");
  await waitForReady(page);
  const shortcuts = page.getByRole("navigation", { name: "Ouvrir le Studio" });
  await expect(shortcuts.getByRole("link")).toHaveCount(2);
  const main = page.getByRole("link", { name: "Nouveau wording" });
  await expect(main).toHaveCount(1);
  await expect(main).toBeInViewport();
  await main.click();
  await expect(page).toHaveURL(/\/studio$/);
  await context.close();
});
