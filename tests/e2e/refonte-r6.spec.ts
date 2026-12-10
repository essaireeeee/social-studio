/**
 * Refonte R6 : champ de date à calendrier, en-tête du Calendrier, cartes d'Idées à une action,
 * fiches à sélection neutre. Le champ natif reste la source de la valeur : les autres tests
 * continuent de le remplir avec `fill("AAAA-MM-JJ")`.
 */
import { expect, test, type Page } from "@playwright/test";
import { resetStorage, waitForReady } from "./helpers";

test.beforeEach(async ({ page }) => {
  await resetStorage();
  await page.setViewportSize({ width: 1440, height: 900 });
});

/** Boutons visibles de `main` dont le fond est exactement le remplissage d'accent. */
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

test("Champ de date : le calendrier écrit dans le champ natif, à la souris et au clavier", async ({
  page,
}) => {
  await page.goto("/events");
  await waitForReady(page);
  await page.getByRole("button", { name: "Nouvel événement" }).click();
  const form = page.getByRole("form", { name: "Nouvel événement" });
  const date = form.getByLabel("Date", { exact: true });
  await form.getByLabel("Numéro").fill("21");
  await date.fill("2031-02-01");

  // Français, semaine du lundi, mois de la valeur du champ.
  await form.getByRole("button", { name: "Ouvrir le calendrier" }).click();
  const calendar = page.locator("[data-slot=calendar]");
  await expect(calendar.getByRole("grid")).toHaveAccessibleName(/février 2031/);
  await expect(calendar.locator("th").first()).toHaveAttribute("aria-label", "lundi");
  await calendar.getByRole("button", { name: /^vendredi 14 février 2031/ }).click();
  await expect(calendar).toBeHidden();
  await expect(date).toHaveValue("2031-02-14");

  // Clavier : le jour choisi a le focus, flèche droite puis Entrée.
  await form.getByRole("button", { name: "Ouvrir le calendrier" }).click();
  await expect(
    calendar.getByRole("button", { name: /14 février 2031, sélectionné/ }),
  ).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(calendar).toBeHidden();
  await expect(date).toHaveValue("2031-02-15");

  // Échap ferme sans rien changer.
  await form.getByRole("button", { name: "Ouvrir le calendrier" }).click();
  await page.keyboard.press("Escape");
  await expect(calendar).toBeHidden();
  await expect(date).toHaveValue("2031-02-15");

  // La valeur choisie est bien celle du formulaire (état React, pas seulement le DOM).
  await form.getByRole("button", { name: "Créer l'événement" }).click();
  await expect(page.getByText("Événement créé")).toBeVisible();
  await page.reload();
  await waitForReady(page);
  await page.getByRole("button", { name: /HEXAGONE MMA 21/ }).click();
  await expect(page.getByLabel("Date", { exact: true })).toHaveValue("2031-02-15");
});

test("Calendrier : en-tête sur une ligne, une seule action pleine, aujourd'hui en neutre", async ({
  page,
}) => {
  await page.goto("/calendar");
  await waitForReady(page);
  const today = page.getByRole("button", { name: "Aujourd'hui", exact: true });
  const period = page.getByTestId("calendar-period");
  const views = page.getByRole("radiogroup", { name: "Vue du calendrier" });
  const settings = page.getByRole("link", { name: "Réglages du calendrier" });
  const boxes = await Promise.all(
    [today, page.getByRole("button", { name: "Période suivante" }), period, views, settings].map(
      async (locator) => (await locator.boundingBox())!,
    ),
  );
  // Une seule ligne : Aujourd'hui, navigation et période à gauche, vues et outils à droite.
  const middle = (box: { y: number; height: number }) => box.y + box.height / 2;
  for (const box of boxes) expect(Math.abs(middle(box) - middle(boxes[0]!))).toBeLessThan(4);
  expect(boxes.map((box) => box.x)).toEqual([...boxes.map((box) => box.x)].sort((a, b) => a - b));

  // Seul « Nouvel élément » est plein ; « Aujourd'hui » et les filtres restent neutres.
  await expect.poll(() => accentButtons(page)).toEqual(["Nouvel élément"]);

  // Vue Mois : la pastille du jour est pleine en couleur de texte, pas en accent.
  await views.getByRole("radio", { name: "Mois", exact: true }).click();
  const marker = page.getByRole("grid", { name: "Mois" }).getByRole("button", {
    name: /^Aujourd'hui, /,
  });
  const colors = await marker.evaluate((el) => {
    const probe = document.createElement("div");
    probe.style.color = "var(--label)";
    document.body.append(probe);
    const label = getComputedStyle(probe).color;
    probe.remove();
    return { background: getComputedStyle(el).backgroundColor, label };
  });
  expect(colors.background).toBe(colors.label);

  // Filtres actifs : le nombre est écrit dans le bouton, toujours neutre.
  await page.getByRole("button", { name: "Filtres" }).click();
  const sheet = page.getByRole("dialog", { name: "Filtres" });
  await sheet.getByRole("button", { name: "Instagram" }).click();
  await sheet.getByRole("button", { name: "Terminé" }).click();
  const filters = page.getByRole("button", { name: "Filtres (1 actifs)" });
  await expect(filters).toHaveText("1");
  await expect.poll(() => accentButtons(page)).toEqual(["Nouvel élément"]);
});

test("Fiches : sélection de la liste en gris, fiche bordée à droite", async ({ page }) => {
  await page.goto("/fighters");
  await waitForReady(page);
  const list = page.getByRole("complementary", { name: "Liste des combattants" });
  const first = list.getByRole("list", { name: "Combattants" }).getByRole("button").first();
  await first.click();
  await expect(first).toHaveAttribute("aria-current", "true");
  const fiche = page.getByRole("region", { name: "Fiche" });
  const [listBox, ficheBox] = [(await list.boundingBox())!, (await fiche.boundingBox())!];
  expect(ficheBox.x).toBeGreaterThan(listBox.x + listBox.width - 1);
  const styles = await first.evaluate((el) => {
    const probe = document.createElement("div");
    probe.style.background = "var(--fill)";
    document.body.append(probe);
    const fill = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return { background: getComputedStyle(el).backgroundColor, fill };
  });
  expect(styles.background).toBe(styles.fill);
  await expect(fiche).toHaveCSS("border-top-width", "1px");
});
