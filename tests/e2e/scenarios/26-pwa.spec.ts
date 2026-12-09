/**
 * Scénario 26 : sur un build de production (`playwright.pwa.config.ts`), seul contexte où le
 * service worker est enregistré. Lancé par `npm run test:pwa`, enchaîné par `test:e2e` et
 * `test:scenarios`.
 */
import { rm } from "node:fs/promises";
import path from "node:path";
import { expect, test } from "@playwright/test";

/** Dossier de données du serveur de production (`STORAGE_DIR` de `playwright.pwa.config.ts`). */
const PWA_STORAGE_DIR = path.join(process.cwd(), ".e2e-data-pwa");

test("26. Installation PWA : manifeste valide, service worker enregistré, interface hors ligne", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();

  // Manifeste : nom, affichage autonome, icônes 192 et 512, écran de départ.
  const manifest = (await (await page.request.get(`${baseURL}/manifest.webmanifest`)).json()) as {
    name: string;
    short_name: string;
    display: string;
    start_url: string;
    icons: { sizes: string; src: string }[];
  };
  expect(manifest.name).toContain("HEXAGONE");
  expect(manifest.display).toBe("standalone");
  expect(manifest.start_url).toBe("/");
  const sizes = manifest.icons.map((i) => i.sizes);
  expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  for (const icon of manifest.icons) {
    expect((await page.request.get(`${baseURL}${icon.src}`)).ok(), icon.src).toBe(true);
  }

  // Service worker actif, Chromium ne relève aucune erreur d'installabilité.
  // Dossier vidé d'abord : la sauvegarde d'un passage précédent ferait proposer la restauration.
  await rm(PWA_STORAGE_DIR, { recursive: true, force: true });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForSelector('html[data-db="ready"]', { state: "attached" });
  expect(
    await page.evaluate(async () => Boolean((await navigator.serviceWorker.ready).active)),
  ).toBe(true);
  const cdp = await context.newCDPSession(page);
  const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
  expect(installabilityErrors).toEqual([]);

  // Hors ligne : l'interface redémarre depuis le cache, les données depuis IndexedDB.
  await page.reload({ waitUntil: "networkidle" });
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('html[data-db="ready"]', { state: "attached", timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Accueil" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Onglets" })).toBeVisible();
  await context.setOffline(false);
  await context.close();
});
