import { expect, test } from "@playwright/test";
import { idbPut, waitForReady } from "../helpers";
import { freshStart } from "./steps";
import { EVENT_14, mainEventFixtures, parisDay } from "./steps-v2";

test("24. Rédiger deux étapes de la campagne : storyline présent, accroches différentes", async ({
  page,
}) => {
  await freshStart(page);
  const fixtures = mainEventFixtures(parisDay(40));
  await idbPut(page, "fighters", fixtures.fighters);
  await idbPut(page, "events", fixtures.events);

  await page.goto(`/campaigns/new?source=fight:${EVENT_14}:0`);
  await waitForReady(page);
  await page.getByLabel("Tagline, fil rouge (facultatif)").fill("Une seule ceinture.");
  await page.getByRole("button", { name: "Valider le storyline et préparer le plan" }).click();
  await expect(page).toHaveURL(/\/campaigns\/view\?id=/);
  const campaign = page.url();

  const texts: string[] = [];
  for (const step of [/^Annonce officielle/, /^Présentation de Paul Martin$/]) {
    await page.goto(campaign);
    await waitForReady(page);
    await page
      .getByRole("listitem", { name: step })
      .getByRole("button", { name: "Rédiger" })
      .click();
    await expect(page).toHaveURL(/\/studio$/);
    await expect(page.getByTestId("campaign-banner")).toContainText("Dupont vs Martin");
    await page.getByRole("button", { name: /GÉNÉRER LES WORDINGS/ }).click();
    const editor = page.getByRole("textbox", { name: /Texte de la variante/ }).first();
    await expect(editor).toBeVisible();
    texts.push(await editor.inputValue());
    // Validée : elle compte parmi les textes déjà écrits de la campagne.
    await page
      .getByRole("article", { name: /Variante 1/ })
      .getByRole("button", { name: "Valider", exact: true })
      .click();
  }

  for (const text of texts) {
    expect(text).toContain("Une ceinture, deux trajectoires");
    expect(text).toContain("Une seule ceinture.");
  }
  const hook = (text: string) => text.split("\n")[0]!;
  expect(hook(texts[0]!)).not.toBe(hook(texts[1]!));
  expect(texts[1]).toContain("Paul Martin");
});
