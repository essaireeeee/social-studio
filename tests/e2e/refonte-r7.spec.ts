/**
 * Refonte R7 : Paramètres en pages à en-tête commun, ADN éditorial, Campagnes et Atelier
 * Français sans couleur du mode hors de l'action principale, menu « ⋯ » du shell sur
 * `ui/dropdown-menu`.
 */
import { expect, test, type Page } from "@playwright/test";
import { idbPut, resetStorage, waitForReady } from "./helpers";

test.beforeEach(async ({ page }) => {
  await resetStorage();
  await page.setViewportSize({ width: 1440, height: 900 });
});

/** Boutons et liens visibles de `main` dont le fond est le remplissage d'accent. */
function accentButtons(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.background = "var(--accent-fill)";
    document.body.append(probe);
    const accent = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return [...document.querySelectorAll("main button, main a")]
      .filter((el) => {
        const box = el.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && getComputedStyle(el).backgroundColor === accent;
      })
      .map((el) => el.getAttribute("aria-label") ?? el.textContent?.trim() ?? "");
  });
}

/** Couleur calculée d'une variable CSS, pour comparer à une propriété calculée. */
function cssColor(page: Page, variable: string): Promise<string> {
  return page.evaluate((name) => {
    const probe = document.createElement("div");
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, variable);
}

test("Paramètres : en-tête commun, au plus une action pleine par section, cartes bordées", async ({
  page,
}) => {
  const sections: [string, string, string[]][] = [
    ["ai", "Intelligence artificielle", []],
    ["preferences", "Préférences", ["Enregistrer les préférences"]],
    ["data", "Gestion des données", []],
    ["users", "Utilisateurs", ["Nouveau profil"]],
    ["news", "Sources d'actualité", ["Ajouter"]],
  ];
  for (const [slug, title, filled] of sections) {
    await page.goto(`/settings/${slug}`);
    await waitForReady(page);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    // La section courante reste marquée dans la barre latérale (navigation verticale).
    await expect(
      page.locator("#app-sidebar").getByRole("link", { name: title, exact: true }),
    ).toHaveAttribute("aria-current", "page");
    // Formulaire chargé avant la mesure (Préférences attend la base).
    for (const name of filled)
      await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
    expect(await accentButtons(page), slug).toEqual(filled);
  }

  // Moteur choisi : contour gris, pas de couleur du mode.
  await page.goto("/settings/ai");
  await waitForReady(page);
  const native = page.getByRole("radio", { name: /Natif/ });
  await expect(native).toHaveAttribute("aria-checked", "true");
  const accent = await cssColor(page, "--accent");
  expect(await native.evaluate((el) => getComputedStyle(el).borderTopColor)).not.toBe(accent);

  // Les actions qui remplacent ou effacent tout ouvrent une confirmation : contour, texte rouge.
  await page.goto("/settings/data");
  await waitForReady(page);
  const reset = page.getByRole("button", { name: "Réinitialiser l'application…" });
  const danger = await cssColor(page, "--danger-text");
  expect(await reset.evaluate((el) => getComputedStyle(el).color)).toBe(danger);
  expect(await reset.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(
    await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.background = "var(--danger-fill)";
      document.body.append(probe);
      const color = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return color;
    }),
  );

  // Profils en liste bordée ; le profil actif porte un libellé, sans couleur du mode.
  await page.goto("/settings/users");
  await waitForReady(page);
  const active = page.getByRole("listitem", { name: "Community Manager" });
  await expect(active).toContainText("Profil actif");
  await expect(page.getByRole("list", { name: "Profils" })).toHaveCSS("border-top-width", "1px");
});

test("ADN éditorial : une seule action pleine, cases à cocher et règles neutres", async ({
  page,
}) => {
  await page.goto("/editorial");
  await waitForReady(page);
  await expect(page.getByRole("heading", { level: 1, name: "ADN éditorial" })).toBeVisible();
  expect(await accentButtons(page)).toEqual(["Analyser la bibliothèque"]);

  const label = await cssColor(page, "--label");
  const boxes = page.locator("main input[type=checkbox]");
  expect(await boxes.count()).toBeGreaterThan(3);
  const colors = await boxes.evaluateAll((els) =>
    els.map((el) => getComputedStyle(el).accentColor),
  );
  expect(new Set(colors)).toEqual(new Set([label]));

  // Une règle modifiée s'enregistre par un bouton à contour, pas un second bouton plein.
  await expect(page.getByRole("heading", { name: "Règles éditoriales" })).toBeVisible();
  const rule = page.locator("main li:has(details)").first();
  await rule.locator("summary").click();
  const flags = rule.getByLabel("Options");
  await flags.fill(`${await flags.inputValue()}m`);
  await expect(rule.getByRole("button", { name: "Enregistrer" })).toBeVisible();
  expect(await accentButtons(page)).toEqual(["Analyser la bibliothèque"]);
  await rule.getByRole("button", { name: "Annuler" }).click();
  await expect(rule.getByRole("button", { name: "Enregistrer" })).toHaveCount(0);
});

const DUPONT = "aaaaaaaa-0000-4000-8000-000000000001";
const MARTIN = "aaaaaaaa-0000-4000-8000-000000000002";
const EVENT = "bbbbbbbb-0000-4000-8000-000000000001";

test("Campagne : « Tout ajouter » seule action pleine, Modifier et Retirer dans le menu de l'étape", async ({
  page,
}) => {
  const now = new Date().toISOString();
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(
    new Date(Date.now() + 40 * 86_400_000),
  );
  const fighter = (id: string, firstName: string, lastName: string) => ({
    id,
    firstName,
    lastName,
    club: "Team Fictive",
    record: { wins: 8, losses: 1, draws: 0, asOf: day },
    fightHistory: [],
    updatedAt: now,
  });
  await page.goto("/campaigns");
  await waitForReady(page);
  await idbPut(page, "fighters", [
    fighter(DUPONT, "Jean", "Dupont"),
    fighter(MARTIN, "Paul", "Martin"),
  ]);
  await idbPut(page, "events", [
    {
      id: EVENT,
      name: "HEXAGONE MMA",
      number: 14,
      date: day,
      city: "Paris",
      venue: "Le Dôme",
      links: [],
      broadcasters: [],
      confirmedSchedule: false,
      fightCard: [{ fighterAId: DUPONT, fighterBId: MARTIN, position: "main", title: true }],
      milestones: [],
      updatedAt: now,
    },
  ]);

  // Création : angles en cartes neutres, un seul bouton plein.
  await page.goto(`/campaigns/new?source=fight:${EVENT}:0`);
  await waitForReady(page);
  const angle = page.getByRole("radio", { name: /Une ceinture, deux trajectoires/ });
  await expect(angle).toHaveAttribute("aria-checked", "true");
  const accent = await cssColor(page, "--accent");
  expect(await angle.evaluate((el) => getComputedStyle(el).borderTopColor)).not.toBe(accent);
  expect(await accentButtons(page)).toEqual(["Valider le storyline et préparer le plan"]);
  await page.getByRole("button", { name: "Valider le storyline et préparer le plan" }).click();
  await expect(page).toHaveURL(/\/campaigns\/view\?id=/);
  await expect(page.getByRole("button", { name: /^Tout ajouter au calendrier/ })).toBeEnabled();

  const filled = await accentButtons(page);
  expect(filled).toHaveLength(1);
  expect(filled[0]).toMatch(/^Tout ajouter au calendrier \(\d+\)$/);

  // Une étape : Accepter, Rédiger, Planifier visibles ; le reste dans « Plus d'actions ».
  const steps = page.locator('[data-testid="campaign-step"]');
  const index = (await steps.evaluateAll((els) => els.map((el) => el.dataset.status))).indexOf(
    "proposed",
  );
  expect(index).toBeGreaterThanOrEqual(0);
  const step = steps.nth(index);
  const title = (await step.getAttribute("aria-label"))!;
  const names = await step
    .getByRole("button")
    .evaluateAll((els) => els.map((el) => el.getAttribute("aria-label") ?? el.textContent!.trim()));
  expect(names).toEqual(["Accepter", "Rédiger", "Planifier", `Plus d'actions : ${title}`]);
  await step.getByRole("button", { name: `Plus d'actions : ${title}` }).click();
  await expect(page.getByRole("menuitem")).toHaveText(["Modifier…", "Retirer du plan"]);
  await page.getByRole("menuitem", { name: "Retirer du plan" }).click();
  await expect(step).toHaveAttribute("data-status", "removed");
  await step.getByRole("button", { name: "Rétablir" }).click();
  await expect(step).toHaveAttribute("data-status", "proposed");

  // Modifier… ouvre la feuille de l'étape.
  await step.getByRole("button", { name: `Plus d'actions : ${title}` }).click();
  await page.getByRole("menuitem", { name: "Modifier…" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("Menu « ⋯ » du téléphone : menu déroulant standard, Rechercher ouvre la palette", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await waitForReady(page);
  await page.getByRole("banner").getByRole("button", { name: "Plus d'actions" }).click();
  const menu = page.getByRole("menu");
  await expect(menu).toHaveAttribute("data-slot", "dropdown-menu-content");
  await expect(menu.getByRole("menuitem")).toHaveText([
    "Rechercher",
    /^Moteur/,
    /^Sauvegarde/,
    /^Profil/,
  ]);
  await expect(menu.getByRole("menuitem", { name: /^Sauvegarde/ })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await menu.getByRole("menuitem", { name: "Rechercher" }).click();
  await expect(page.getByRole("dialog", { name: /Rechercher/ })).toBeVisible();
});
