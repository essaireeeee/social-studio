/**
 * Refonte R4 : Studio en trois panneaux redimensionnables sur ordinateur, brief repliable,
 * deux actions visibles par variante (Copier, Valider) et le reste dans « Plus d'actions ».
 * Un seul bouton rempli de l'accent à l'écran : Générer.
 */
import { expect, test, type Page } from "@playwright/test";
import { resetStorage, waitForReady } from "./helpers";

test.beforeEach(async () => {
  await resetStorage();
});

async function generateKo(page: Page) {
  await page.goto("/studio");
  await waitForReady(page);
  await expect(page.getByRole("button", { name: /GÉNÉRER LES WORDINGS/ })).toBeVisible();
  await page.keyboard.press("2");
  await page.keyboard.type("Karim Fictif");
  await page.keyboard.press("Tab");
  await page.keyboard.type("Tom Essai");
  await page.keyboard.press("Control+Enter");
  await expect(page.getByRole("article", { name: /Variante 1/ })).toBeVisible();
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

test("1 440 px : brief repliable, poignées de redimensionnement, Générer seul bouton d'accent", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await generateKo(page);

  await expect(page.getByRole("separator", { name: "Largeur du brief" })).toBeVisible();
  await expect(page.getByRole("separator", { name: "Largeur de l'aperçu" })).toBeVisible();

  const filled = await accentButtons(page);
  expect(filled).toHaveLength(1);
  expect(filled[0]).toMatch(/GÉNÉRER LES WORDINGS/);

  const brief = page.getByRole("region", { name: "Brief", exact: true });
  await page.getByRole("button", { name: "Replier le brief" }).click();
  await expect(brief).toBeHidden();
  await page.getByRole("button", { name: "Déplier le brief" }).click();
  await expect(brief).toBeVisible();
  await expect(page.getByRole("button", { name: /GÉNÉRER LES WORDINGS/ })).toBeVisible();
});

test("variante : Copier et Valider visibles, les autres actions dans le menu", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await generateKo(page);

  const card = page.getByRole("article", { name: /Variante 1/ });
  await expect(card.getByRole("button", { name: "Copier" })).toBeVisible();
  await expect(card.getByRole("button", { name: "Valider", exact: true })).toBeVisible();
  await expect(card.getByRole("button", { name: "Enregistrer dans la bibliothèque" })).toHaveCount(
    0,
  );

  await card.getByRole("button", { name: "Plus d'actions" }).click();
  const menu = page.getByRole("menu");
  await expect(menu.getByRole("menuitem")).toHaveText([
    "Planifier",
    "Garder l'accroche",
    "Enregistrer dans la bibliothèque",
    "Marquer comme publié…",
  ]);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();

  // Après validation : statut lisible et Planifier devient visible ; le menu propose de rouvrir.
  await card.getByRole("button", { name: "Valider", exact: true }).click();
  // Le badge de la carte et le statut à côté des actions disent tous deux « Validée ».
  await expect(card.getByText("Validée", { exact: true })).toHaveCount(2);
  await expect(card.getByRole("button", { name: "Planifier" })).toBeVisible();
  await card.getByRole("button", { name: "Plus d'actions" }).click();
  await expect(page.getByRole("menuitem", { name: "Retirer la validation" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Planifier" })).toHaveCount(0);
});
