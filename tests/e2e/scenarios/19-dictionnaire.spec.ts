import { expect, test } from "@playwright/test";
import { waitForReady } from "../helpers";
import { freshStart } from "./steps";

test("19. Nom de combattant inconnu ajouté au dictionnaire : n'est plus signalé", async ({
  page,
}) => {
  await freshStart(page);
  // « Karim Mardi » : inconnu de la base, son nom ressemble à un jour de la semaine.
  const text = "Victoire de Karim Mardi au premier round. On se retrouve Mardi soir.";
  const check = async () => {
    await page.goto("/french");
    await waitForReady(page);
    await page.getByRole("textbox", { name: "Texte à vérifier" }).fill(text);
  };
  await check();
  const marks = page.locator('mark[data-issue^="local:maj-jours:"]');
  await expect(marks).toHaveCount(2);

  // Ajout du nom complet dans Atelier Français > Dictionnaire.
  await page.goto("/french/dictionary");
  await waitForReady(page);
  await page.getByRole("textbox", { name: "Mot à ajouter" }).fill("Karim Mardi");
  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(
    page.getByRole("region", { name: /Mes mots/ }).getByText("Karim Mardi", { exact: true }),
  ).toBeVisible();

  // Le nom n'est plus signalé ; le vrai jour en majuscule l'est toujours.
  await check();
  await expect(marks).toHaveCount(1);
  await expect(marks).toHaveAttribute("data-issue", `local:maj-jours:${text.lastIndexOf("Mardi")}`);
});
