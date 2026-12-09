import { expect, test, type Page } from "@playwright/test";
import { resetStorage, waitForReady } from "./helpers";

test.beforeEach(async ({ page }) => {
  await resetStorage();
  await page.goto("/editorial");
  await waitForReady(page);
});

/** Nom accessible de l'élément focalisé (libellé ARIA, sinon texte). */
function focused(page: Page): Promise<string> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return "";
    return (el.getAttribute("aria-label") ?? el.textContent ?? "").replace(/\s+/g, " ").trim();
  });
}

async function tabStops(page: Page, count: number): Promise<string[]> {
  const stops: string[] = [];
  for (let i = 0; i < count; i += 1) {
    await page.keyboard.press("Tab");
    stops.push(await focused(page));
  }
  return stops;
}

test("navigation complète au clavier", async ({ page }) => {
  // Refonte R2 : lien d'évitement, barre latérale (mode, sections, état), puis barre de
  // navigation (repli de la barre latérale, Session Live, recherche, thème).
  await expect(page.getByRole("button", { name: "Démarrer une Session Live" })).toBeVisible();
  const stops = await tabStops(page, 45);
  expect(stops[0]).toBe("Aller au contenu");
  const expected = [
    "HEXAGONE MMA Social Studio : accueil",
    "LIVE SHOW",
    "Accueil",
    "Bibliothèque de wordings",
    "Combattants",
    "Événements",
    "Hashtags & signatures",
    "ADN éditorial",
    "Historique",
    "Publications validées",
    "Intelligence artificielle",
    "Préférences",
    "Gestion des données",
    "Utilisateurs",
    "Moteur : Natif",
    "Replier la barre latérale",
    "Démarrer une Session Live",
    "Rechercher",
    "Passer en thème",
  ];
  // Chaque arrêt attendu apparaît, dans cet ordre.
  const positions = expected.map((name) => stops.findIndex((stop) => stop.includes(name)));
  expect(
    positions.every((p) => p >= 0),
    stops.join(" | "),
  ).toBe(true);
  expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  expect(stops).toEqual(expect.arrayContaining(["Social Studio", "LIVE SHOW"]));

  // Lien d'évitement : le focus passe au contenu.
  await page.reload();
  await waitForReady(page);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("contenu");

  // Sélecteur de mode : flèche droite = DAILY & MEDIA.
  await page.getByRole("radio", { name: /LIVE SHOW/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "daily");
  await expect(page.getByRole("radio", { name: /DAILY & MEDIA/ })).toHaveAttribute(
    "aria-checked",
    "true",
  );

  // Lien de la barre latérale au clavier.
  await page.getByRole("link", { name: "Intelligence artificielle", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/settings\/ai$/);
  await expect(
    page.getByRole("link", { name: "Intelligence artificielle", exact: true }),
  ).toHaveAttribute("aria-current", "page");

  // Tous les écrans V2 sont livrés (Idées en V2-5) : plus aucune entrée désactivée, et
  // Idées est atteint par la tabulation comme les autres.
  await expect(page.locator('nav [aria-disabled="true"]:visible')).toHaveCount(0);
  expect(stops.some((stop) => stop.includes("Idées"))).toBe(true);
});

test("barre latérale repliable en icônes, état mémorisé après actualisation", async ({ page }) => {
  const sidebar = page.locator("#app-sidebar");
  await expect(sidebar).toBeVisible();
  await expect(sidebar).toHaveCSS("width", "260px");
  const toggle = page.getByRole("button", { name: "Replier la barre latérale" });
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(sidebar).toHaveCSS("width", "48px");
  await expect(page.getByRole("button", { name: "Déplier la barre latérale" })).toHaveAttribute(
    "aria-expanded",
    "false",
  );

  // Les entrées restent atteignables : libellé dans le nom accessible, infobulle au survol.
  const calendar = sidebar.getByRole("link", { name: "Calendrier", exact: true });
  await expect(calendar).toBeVisible();
  await calendar.hover();
  await expect(page.getByRole("tooltip")).toHaveText("Calendrier");
  // Le mode se change toujours depuis la colonne d'icônes.
  await sidebar.getByRole("radio", { name: /DAILY & MEDIA/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "daily");

  await page.reload();
  await waitForReady(page);
  await expect(page.locator("html")).toHaveAttribute("data-sidebar", "collapsed");
  await expect(sidebar).toHaveCSS("width", "48px");

  await page.getByRole("button", { name: "Déplier la barre latérale" }).click();
  await expect(sidebar).toHaveCSS("width", "260px");
  await expect(page.getByRole("button", { name: "Replier la barre latérale" })).toBeVisible();
});

test("mode persistant après actualisation, Alt+L / Alt+D", async ({ page }) => {
  await expect(page.locator("html")).toHaveAttribute("data-mode", "live");
  await expect(page.getByRole("region", { name: "Session Live" })).toBeVisible();

  await page.keyboard.press("Alt+KeyD");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "daily");
  await expect(page.getByRole("region", { name: "Session Live" })).toHaveCount(0);

  await page.reload();
  await waitForReady(page);
  await expect(page.locator("html")).toHaveAttribute("data-mode", "daily");
  await expect(page.getByRole("radio", { name: /DAILY & MEDIA/ })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  const accent = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue("--accent").trim(),
  );
  expect(accent.toLowerCase()).toBe("#d97706");

  await page.keyboard.press("Alt+KeyL");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "live");
});

test("Session Live : pastille, démarrage, survie à l'actualisation, fin confirmée", async ({
  page,
}) => {
  // Refonte R2 : la session est une pastille de la barre de navigation ; son détail s'ouvre
  // dans une fenêtre ancrée (feuille sur téléphone).
  const bar = page.getByRole("region", { name: "Session Live" });
  const pill = bar.getByRole("button", { name: /^Session Live en cours/ });
  const details = page.getByRole("dialog", { name: "Session Live", exact: true });
  await bar.getByRole("button", { name: "Démarrer une Session Live" }).click();
  const dialog = page.getByRole("dialog", { name: "Démarrer une Session Live" });

  // Seul le nom est obligatoire.
  await dialog.getByRole("button", { name: "Démarrer la session" }).click();
  await expect(dialog.getByText("Le nom de l'événement est obligatoire.")).toBeVisible();

  await dialog.getByLabel("Nom de l'événement *").fill("HEXAGONE MMA");
  await dialog.getByLabel("Numéro").fill("12");
  await dialog.getByLabel("Ville").fill("Paris");
  await dialog.getByLabel("Diffusion").fill("RMC SPORT");
  await dialog.getByRole("button", { name: "Démarrer la session" }).click();
  await expect(dialog).toBeHidden();
  await expect(pill).toHaveText("HEXAGONE MMA 12 · Paris");
  await expect(pill).toHaveAccessibleName(
    "Session Live en cours : HEXAGONE MMA 12 · Paris · Diffusion : RMC SPORT",
  );
  // La pastille ne prend pas de hauteur sous la barre de navigation.
  await expect(
    page.getByRole("banner").getByRole("region", { name: "Session Live" }),
  ).toBeVisible();

  await page.reload();
  await waitForReady(page);
  await expect(pill).toContainText("HEXAGONE MMA 12");

  // Détail, puis modifier.
  await pill.click();
  await expect(details).toContainText("ÉVÉNEMENT ACTIF");
  await expect(details).toContainText("Diffusion : RMC SPORT");
  await details.getByRole("button", { name: "Modifier" }).click();
  const edit = page.getByRole("dialog", { name: "Modifier la Session Live" });
  await expect(edit.getByLabel("Ville")).toHaveValue("Paris");
  await edit.getByLabel("Ville").fill("Lyon");
  await edit.getByRole("button", { name: "Enregistrer" }).click();
  await expect(pill).toContainText("Lyon");

  // Terminer, avec confirmation.
  await pill.click();
  await details.getByRole("button", { name: "Terminer" }).click();
  const confirm = page.getByRole("alertdialog", { name: "Terminer la Session Live ?" });
  await confirm.getByRole("button", { name: "Annuler" }).click();
  await expect(pill).toContainText("HEXAGONE MMA 12");
  await pill.click();
  await details.getByRole("button", { name: "Terminer" }).click();
  await confirm.getByRole("button", { name: "Terminer la session" }).click();
  await expect(bar.getByRole("button", { name: "Démarrer une Session Live" })).toBeVisible();
  await expect(pill).toHaveCount(0);
});

test("palette Ctrl+K : actions et recherche au clavier", async ({ page }) => {
  await page.keyboard.press("Control+KeyK");
  const palette = page.getByRole("dialog", { name: "Rechercher ou lancer une action" });
  await expect(palette).toBeVisible();
  await page.keyboard.type("daily");
  await expect(palette.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(palette).toBeHidden();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "daily");

  // Recherche dans les wordings : l'exemple fictif garde son badge.
  await page.keyboard.press("Control+KeyK");
  await page.keyboard.type("premier round");
  const option = palette.getByRole("option", { name: /KO AU PREMIER ROUND/ });
  await expect(option).toBeVisible();
  await expect(option).toContainText("Exemple fictif");
  for (let i = 0; i < 10 && (await option.getAttribute("aria-selected")) !== "true"; i += 1) {
    await page.keyboard.press("ArrowDown");
  }
  await page.keyboard.press("Enter");
  const sheet = page.getByRole("dialog", { name: "KO / TKO" });
  await expect(sheet).toContainText("EXEMPLE FICTIF : À REMPLACER PAR UNE PUBLICATION OFFICIELLE");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();

  // Aucun résultat : message explicite.
  await page.keyboard.press("Control+KeyK");
  await page.keyboard.type("zzzz");
  await expect(palette).toContainText("Aucun résultat pour « zzzz ».");

  // Refonte R2 (cmdk) : la première option est active d'office, Entrée la lance.
  await page.keyboard.press("Escape");
  await expect(palette).toBeHidden();
  await page.keyboard.press("Control+KeyK");
  await page.keyboard.type("barre");
  await expect(palette.getByRole("option", { name: "Replier la barre latérale" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.keyboard.press("Enter");
  await expect(page.locator("#app-sidebar")).toHaveCSS("width", "48px");
});
