/**
 * Refonte R5 : Bibliothèque et Historique en table sur ordinateur. Critère du lot : tri,
 * sélection et actions groupées couverts en e2e. Données écrites dans IndexedDB, vues après
 * rechargement.
 */
import { readFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { createWording } from "@/lib/database/wording-factory";
import { idbPut, resetStorage, waitForReady } from "./helpers";

test.beforeEach(async ({ page }) => {
  await resetStorage();
  await page.setViewportSize({ width: 1440, height: 900 });
});

const DAY = 86_400_000;
const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * DAY).toISOString();
const id = (prefix: string, n: number) => `${prefix}-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** Textes des lignes affichées, dans l'ordre (colonne Publication ou Texte final). */
async function rowTexts(table: Locator): Promise<string[]> {
  const rows = table.getByRole("row");
  const n = await rows.count();
  const texts: string[] = [];
  for (let i = 1; i < n; i += 1) {
    const text = await rows.nth(i).getByRole("button").first().textContent();
    texts.push((text ?? "").split(" ")[0] ?? "");
  }
  return texts;
}

/** Boutons visibles dont le fond est exactement le remplissage d'accent (`bg-accent`). */
function accentButtons(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.background = "var(--accent-fill)";
    document.body.append(probe);
    const accent = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return [...document.querySelectorAll("main button")]
      .filter((el) => {
        const box = el.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && getComputedStyle(el).backgroundColor === accent;
      })
      .map((el) => el.getAttribute("aria-label") ?? el.textContent?.trim() ?? "");
  });
}

test("Bibliothèque : tri par colonne, sélection (Maj+clic), références, export CSV, suppression", async ({
  page,
}) => {
  const now = new Date("2026-06-01T10:00:00.000Z");
  const posts = [
    ["Alpha", "2026-03-01", "live_ko"],
    ["Bravo", "2026-05-01", "daily_ticketing"],
    ["Charlie", "2026-01-15", "live_sub"],
  ] as const;
  const wordings = await Promise.all(
    posts.map(([name, date, categoryId]) =>
      createWording(
        {
          text: `${name} : publication de test de HEXAGONE MMA.`,
          mode: categoryId.startsWith("live") ? "live" : "daily",
          categoryId,
          platform: "instagram",
          source: "manual",
          status: "published",
          date,
        },
        now,
      ),
    ),
  );
  await page.goto("/library");
  await waitForReady(page);
  await idbPut(page, "wordings", wordings);
  await page.reload();
  await waitForReady(page);

  const table = page.getByRole("table", { name: "Publications de la bibliothèque" });
  const date = table.getByRole("columnheader", { name: "Date" });
  // Sans tri de colonne : ordre de « Trier par » (date de publication, la plus récente d'abord).
  await expect(date).toHaveAttribute("aria-sort", "none");
  expect(await rowTexts(table)).toEqual(["Bravo", "Alpha", "Charlie"]);

  await date.getByRole("button").click();
  await expect(date).toHaveAttribute("aria-sort", "descending");
  await date.getByRole("button").click();
  await expect(date).toHaveAttribute("aria-sort", "ascending");
  expect(await rowTexts(table)).toEqual(["Charlie", "Alpha", "Bravo"]);
  // Troisième clic : le tri de colonne est retiré, l'ordre de base revient.
  await date.getByRole("button").click();
  await expect(date).toHaveAttribute("aria-sort", "none");
  expect(await rowTexts(table)).toEqual(["Bravo", "Alpha", "Charlie"]);

  // Sélection : une ligne, puis Maj+clic pour la plage.
  const bar = page.getByRole("toolbar", { name: "Actions sur la sélection" });
  await expect(bar).toHaveCount(0);
  await table.getByRole("checkbox", { name: /^Sélectionner : Bravo/ }).check();
  await expect(bar).toContainText("1 publication sélectionnée");
  await table
    .getByRole("checkbox", { name: /^Sélectionner : Charlie/ })
    .click({ modifiers: ["Shift"] });
  await expect(bar).toContainText("3 publications sélectionnées");
  await expect(table.getByRole("checkbox", { name: "Tout sélectionner" })).toBeChecked();
  await expect(table.locator('tr[aria-selected="true"]')).toHaveCount(3);
  // Actions groupées : boutons neutres, « Ajouter » reste la seule action pleine.
  expect(await accentButtons(page)).toEqual(["Ajouter"]);

  await bar.getByRole("button", { name: "Retirer des références" }).click();
  await expect(page.getByText("3 publications retirées des références")).toBeVisible();
  await expect(table.getByText("Hors références")).toHaveCount(3);
  await bar.getByRole("button", { name: "Ajouter aux références" }).click();
  await expect(page.getByText("3 publications ajoutées aux références")).toBeVisible();
  await expect(table.getByText("Hors références")).toHaveCount(0);

  const download = page.waitForEvent("download");
  await bar.getByRole("button", { name: "Exporter en CSV" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^hexagone-studio-bibliotheque-selection-.*\.csv$/);
  const csv = await readFile((await file.path())!, "utf8");
  for (const [name] of posts) expect(csv).toContain(`${name} : publication de test`);

  // « Tout sélectionner » décoche tout ; une nouvelle recherche vide aussi la sélection.
  await table.getByRole("checkbox", { name: "Tout sélectionner" }).uncheck();
  await expect(bar).toHaveCount(0);
  await table.getByRole("checkbox", { name: /^Sélectionner : Alpha/ }).check();
  await page.getByRole("searchbox").fill("publication");
  await expect(bar).toHaveCount(0);
  await page.getByRole("searchbox").fill("");

  // Suppression groupée, confirmée.
  await table.getByRole("checkbox", { name: /^Sélectionner : Alpha/ }).check();
  await table.getByRole("checkbox", { name: /^Sélectionner : Bravo/ }).check();
  await bar.getByRole("button", { name: "Supprimer…" }).click();
  const confirm = page.getByRole("alertdialog", { name: "Supprimer 2 publications ?" });
  await confirm.getByRole("button", { name: "Supprimer" }).click();
  await expect(page.getByText("2 publications supprimées")).toBeVisible();
  await expect(page.getByTestId("library-count")).toHaveText(/^1 publication sur 7/);
  expect(await rowTexts(table)).toEqual(["Charlie"]);
  await expect(bar).toHaveCount(0);
});

function generation(n: number, status: string, offsetDays: number) {
  return {
    id: id("ffffffff", n),
    createdAt: iso(offsetDays),
    updatedAt: iso(offsetDays),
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
          {
            id: id("cdcdcdcd", n),
            text: `Texte${n} de la génération.`,
            createdAt: iso(offsetDays),
            origin: "native",
          },
        ],
      },
    ],
    status,
  };
}

test("Historique : tri par statut, sélection, « Ajouter comme référence » groupé", async ({
  page,
}) => {
  await page.goto("/history");
  await waitForReady(page);
  await idbPut(page, "generations", [
    generation(1, "draft", -3),
    generation(2, "validated", -2),
    generation(3, "published", -1),
  ]);
  await page.reload();
  await waitForReady(page);

  const table = page.getByRole("table", { name: "Historique des générations" });
  await expect(table.getByRole("columnheader", { name: "Date" })).toHaveAttribute(
    "aria-sort",
    "descending",
  );
  expect(await rowTexts(table)).toEqual(["Texte3", "Texte2", "Texte1"]);

  // Statut : ordre du cycle de vie (brouillon → publié), puis inverse ; jamais sans tri.
  const status = table.getByRole("columnheader", { name: "Statut" });
  await status.getByRole("button").click();
  await expect(status).toHaveAttribute("aria-sort", "ascending");
  expect(await rowTexts(table)).toEqual(["Texte1", "Texte2", "Texte3"]);
  await status.getByRole("button").click();
  await expect(status).toHaveAttribute("aria-sort", "descending");
  await status.getByRole("button").click();
  await expect(status).toHaveAttribute("aria-sort", "ascending");

  // Les trois cochées : le brouillon est ignoré, les deux autres entrent dans la bibliothèque.
  await table.getByRole("checkbox", { name: "Tout sélectionner" }).check();
  const bar = page.getByRole("toolbar", { name: "Actions sur la sélection" });
  await expect(bar).toContainText("3 générations sélectionnées");
  await bar.getByRole("button", { name: "Ajouter comme référence" }).click();
  await expect(
    page.getByText(
      "2 générations ajoutées comme référence (1 ignorée : non validée ou déjà dans la bibliothèque)",
    ),
  ).toBeVisible();
  await expect(bar).toHaveCount(0);

  // Déjà versée : rien n'est ajouté une seconde fois.
  await table
    .getByRole("checkbox", { name: /^Sélectionner : / })
    .nth(1)
    .check();
  await bar.getByRole("button", { name: "Ajouter comme référence" }).click();
  await expect(page.getByText(/^Aucune génération ajoutée/)).toBeVisible();

  await page.goto("/validated");
  await waitForReady(page);
  await expect(page.getByText("Aucune publication validée en attente.")).toBeVisible();
  await page.goto("/library");
  await waitForReady(page);
  await expect(page.getByTestId("library-count")).toHaveText(/^2 publications sur 8/);
});
