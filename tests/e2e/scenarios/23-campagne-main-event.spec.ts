import { expect, test } from "@playwright/test";
import { idbPut } from "../helpers";
import { chooseDaily, freshStart, openStudio } from "./steps";
import { dayPlus, db, mainEventFixtures, parisDay } from "./steps-v2";

test("23. Campagne depuis une annonce de main event : storyline validé, tout ajouté au calendrier", async ({
  page,
}) => {
  await freshStart(page);
  const eventDay = parisDay(40);
  const fixtures = mainEventFixtures(eventDay, parisDay(39));
  await idbPut(page, "fighters", fixtures.fighters);
  await idbPut(page, "events", fixtures.events);

  // Annonce du main event, générée puis validée dans le Studio.
  await openStudio(page, "daily");
  await chooseDaily(page, "Main / Co-main Event");
  await page.getByLabel("Combattant A").fill("Jean Dupont");
  await page
    .getByRole("option", { name: /Jean Dupont/ })
    .first()
    .click();
  await page.getByLabel("Combattant B").fill("Paul Martin");
  await page
    .getByRole("option", { name: /Paul Martin/ })
    .first()
    .click();
  await page.getByLabel("Événement", { exact: true }).fill("HEXAGONE MMA 14");
  await page.getByLabel("Position sur la carte").selectOption("Main event");
  await page.getByRole("button", { name: /GÉNÉRER LES WORDINGS/ }).click();
  const card = page.getByRole("article", { name: /Variante 1/ });
  await card.getByRole("button", { name: "Valider", exact: true }).click();
  // Refonte R4 : la campagne s'ouvre depuis le menu « Plus d'actions » de la variante validée.
  await card.getByRole("button", { name: "Plus d'actions" }).click();
  await page.getByRole("menuitem", { name: "Créer la campagne de ce combat" }).click();
  await expect(page).toHaveURL(/\/campaigns\/new\?source=generation:/);

  // Storyline : angle proposé à partir des fiches, validé.
  const angle = page.getByRole("radio", { name: /Une ceinture, deux trajectoires/ });
  await expect(angle).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("campaign-facts")).toContainText("8-1-0");
  await page.getByLabel("Tagline, fil rouge (facultatif)").fill("Une seule ceinture.");
  await page.getByRole("button", { name: "Valider le storyline et préparer le plan" }).click();
  await expect(page).toHaveURL(/\/campaigns\/view\?id=/);
  await expect(page.getByTestId("storyline-card")).toContainText("Validé");

  // Plan complet jusqu'au lendemain du combat.
  const steps = page.locator('[data-testid="campaign-step"]:not([data-status="removed"])');
  const count = await steps.count();
  expect(count).toBeGreaterThanOrEqual(12);
  await expect(page.getByRole("listitem", { name: "Pesée" })).toBeVisible();
  await expect(page.getByRole("listitem", { name: /^Réaction/ })).toBeVisible();

  // En un geste.
  await page
    .getByRole("button", { name: new RegExp(`Tout ajouter au calendrier \\(${count}\\)`) })
    .click();
  await expect(page.getByText(new RegExp(`${count} étapes ajoutées au calendrier`))).toBeVisible();
  const data = await db<{
    calendarItems: { scheduledAt?: string; status: string; type: string }[];
    campaigns: { status: string }[];
  }>(page);
  expect(data.calendarItems).toHaveLength(count);
  // Datées, ou « À confirmer » sans date quand l'étape dépend d'une information absente
  // de la fiche (relais média sans journée média saisie).
  for (const item of data.calendarItems) {
    expect(item.type).toBe("campaign_step");
    expect(["idea", "to_confirm"]).toContain(item.status);
    expect(Boolean(item.scheduledAt)).toBe(item.status === "idea");
  }
  const days = data.calendarItems
    .filter((i) => i.scheduledAt)
    .map((i) =>
      new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(
        new Date(i.scheduledAt!),
      ),
    );
  expect(days.every((d) => d >= parisDay(0))).toBe(true);
  expect(days).toContain(dayPlus(eventDay, 1));
  expect(data.campaigns[0]!.status).toBe("active");
  await expect(page.getByRole("button", { name: /Tout ajouter au calendrier/ })).toBeDisabled();
});
