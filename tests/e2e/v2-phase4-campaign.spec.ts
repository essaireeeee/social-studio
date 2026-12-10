/**
 * V2-4 : plans de campagne à partir d'une annonce de combat (section 8 de PROMPT_V2.md).
 */
import { expect, test, type Page } from "@playwright/test";
import { idbDump, idbPut, resetStorage, waitForReady } from "./helpers";

test.beforeEach(async () => {
  await resetStorage();
});

const TZ = "Europe/Paris";
const parisDay = (offsetDays = 0) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(
    new Date(Date.now() + offsetDays * 86_400_000),
  );
const DUPONT = "aaaaaaaa-0000-4000-8000-000000000001";
const MARTIN = "aaaaaaaa-0000-4000-8000-000000000002";
const EVENT = "bbbbbbbb-0000-4000-8000-000000000001";
const now = new Date().toISOString();

const fighter = (id: string, firstName: string, lastName: string) => ({
  id,
  firstName,
  lastName,
  club: "Team Fictive",
  record: { wins: 8, losses: 1, draws: 0, asOf: parisDay(-30) },
  fightHistory: [],
  updatedAt: now,
});

/** Fiches de test : deux combattants, un événement avec son combat principal pour le titre. */
async function seed(
  page: Page,
  event: { date?: string; weighIn?: { date: string; confirmed: boolean } },
) {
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
      date: event.date,
      city: "Paris",
      venue: "Le Dôme",
      links: [],
      broadcasters: [],
      confirmedSchedule: false,
      fightCard: [{ fighterAId: DUPONT, fighterBId: MARTIN, position: "main", title: true }],
      milestones: event.weighIn ? [{ type: "weigh_in", ...event.weighIn }] : [],
      updatedAt: now,
    },
  ]);
}

/** Storyline proposé (« Une ceinture, deux trajectoires »), tagline, puis le plan. */
async function createCampaign(page: Page, tagline = "Une seule ceinture.") {
  await page.goto(`/campaigns/new?source=fight:${EVENT}:0`);
  await waitForReady(page);
  const angle = page.getByRole("radio", { name: /Une ceinture, deux trajectoires/ });
  await expect(angle).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("campaign-facts")).toContainText("8-1-0");
  await page.getByLabel("Tagline, fil rouge (facultatif)").fill(tagline);
  await page.getByLabel(/Mots-clés de campagne/).fill("ceinture, trajectoire");
  await page.getByRole("button", { name: "Valider le storyline et préparer le plan" }).click();
  await expect(page).toHaveURL(/\/campaigns\/view\?id=[0-9a-f-]{36}$/);
  await expect(page.getByTestId("storyline-card")).toContainText("Validé");
}

const activeSteps = (page: Page) =>
  page.locator('[data-testid="campaign-step"]:not([data-status="removed"])');

test("main event daté, pesée confirmée : plan de 12 à 15 étapes, pesée à sa date, rien avant aujourd'hui", async ({
  page,
}) => {
  const eventDay = parisDay(40);
  const weighIn = parisDay(39);
  await seed(page, { date: eventDay, weighIn: { date: weighIn, confirmed: true } });
  await createCampaign(page);

  const count = await activeSteps(page).count();
  expect(count).toBeGreaterThanOrEqual(12);
  expect(count).toBeLessThanOrEqual(15);
  const [y, m, d] = weighIn.split("-").map(Number) as [number, number, number];
  const weighLabel = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  })
    .format(new Date(Date.UTC(y, m - 1, d)))
    .replace(/^(\S+) 1 /, "$1 1er ");
  await expect(
    page.getByRole("listitem", { name: "Pesée" }).getByTestId("step-when"),
  ).toContainText(weighLabel);

  // « Tout ajouter au calendrier » : le plan natif part en un geste (section 12).
  await page
    .getByRole("button", { name: new RegExp(`Tout ajouter au calendrier \\(${count}\\)`) })
    .click();
  await expect(page.getByText(new RegExp(`${count} étapes ajoutées au calendrier`))).toBeVisible();

  // Aucune étape datée avant aujourd'hui (données enregistrées).
  const data = JSON.parse(await idbDump(page)) as {
    calendarItems: { scheduledAt?: string; status: string }[];
    campaigns: { steps: { relativeDay: number; status: string }[] }[];
  };
  const today = parisDay(0);
  for (const step of data.campaigns[0]!.steps.filter((s) => s.status !== "removed")) {
    const [ey, em, ed] = eventDay.split("-").map(Number) as [number, number, number];
    const day = new Date(Date.UTC(ey, em - 1, ed + step.relativeDay)).toISOString().slice(0, 10);
    expect(day >= today).toBe(true);
  }
  expect(data.calendarItems).toHaveLength(count);
  // Datées, sauf le relais média qui attend une journée média : « À confirmer », sans date.
  for (const item of data.calendarItems)
    expect(Boolean(item.scheduledAt)).toBe(item.status === "idea");
  await page.goto("/calendar");
  await waitForReady(page);
  await page.getByRole("radio", { name: "Agenda", exact: true }).click();
  await expect(
    page.getByTestId("calendar-entry").filter({ hasText: "Annonce officielle" }),
  ).toBeVisible();
});

test("pesée non confirmée : étape « À confirmer », ajoutée au calendrier sans date", async ({
  page,
}) => {
  await seed(page, { date: parisDay(40), weighIn: { date: parisDay(39), confirmed: false } });
  await createCampaign(page);
  const weigh = page.getByRole("listitem", { name: "Pesée" });
  await expect(weigh.getByTestId("step-when")).toHaveText("À confirmer : pesée non confirmée");
  await weigh.getByRole("button", { name: "Planifier" }).click();
  await expect(page.getByText(/dont 1 « À confirmer »/)).toBeVisible();
  const data = JSON.parse(await idbDump(page)) as {
    calendarItems: { status: string; scheduledAt?: string }[];
  };
  expect(data.calendarItems).toEqual([expect.objectContaining({ status: "to_confirm" })]);
  expect(data.calendarItems[0]!.scheduledAt).toBeUndefined();
});

test("événement sans date : plan relatif, aucune date absolue, bannière", async ({ page }) => {
  await seed(page, {});
  await createCampaign(page);
  await expect(
    page.getByText("Ajoutez la date de l'événement pour programmer la campagne."),
  ).toBeVisible();
  const whens = await activeSteps(page).getByTestId("step-when").allTextContents();
  expect(whens.length).toBeGreaterThan(0);
  for (const when of whens) expect(when).toMatch(/^J([+-]\d+)?$/);
});

test("trois générations successives dans la campagne : accroches différentes, angle et tagline présents", async ({
  page,
}) => {
  await seed(page, { date: parisDay(40) });
  await createCampaign(page, "Une seule ceinture.");
  const campaignUrl = page.url();
  const hooks: string[] = [];
  for (const name of [/^Annonce officielle/, /^Présentation de Jean Dupont$/, /^L'enjeu/]) {
    await page.goto(campaignUrl);
    await waitForReady(page);
    await page.getByRole("listitem", { name }).getByRole("button", { name: "Rédiger" }).click();
    await expect(page).toHaveURL(/\/studio$/);
    await expect(page.getByTestId("campaign-banner")).toContainText("Dupont vs Martin");
    await page.getByRole("button", { name: /GÉNÉRER LES WORDINGS/ }).click();
    const editor = page.getByRole("textbox", { name: /Texte de la variante/ }).first();
    await expect(editor).toBeVisible();
    const text = await editor.inputValue();
    expect(text).toContain("Une ceinture, deux trajectoires");
    expect(text).toContain("Une seule ceinture.");
    hooks.push(text.split("\n")[0]!);
  }
  expect(new Set(hooks).size).toBe(3);
});

test("Studio : « Créer la campagne de ce combat » sous l'annonce validée", async ({ page }) => {
  await seed(page, { date: parisDay(40) });
  await page.goto("/studio?mode=daily");
  await waitForReady(page);
  await page.getByLabel("Rechercher une catégorie").fill("Annonce de combat");
  await page.getByRole("button", { name: /Annonce de combat/ }).click();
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
  await page.getByRole("button", { name: /GÉNÉRER LES WORDINGS/ }).click();
  const card = page.getByRole("article", { name: /Variante 1/ });
  await card.getByRole("button", { name: "Valider", exact: true }).click();
  // Refonte R4 : la campagne s'ouvre depuis le menu « Plus d'actions » de la variante validée.
  await card.getByRole("button", { name: "Plus d'actions" }).click();
  await page.getByRole("menuitem", { name: "Créer la campagne de ce combat" }).click();
  await expect(page).toHaveURL(/\/campaigns\/new\?source=generation:/);
  await expect(
    page.getByRole("radio", { name: /Une ceinture, deux trajectoires|Angle libre/ }).first(),
  ).toBeVisible();
});

test("réglages : heure préférée et rappel par défaut appliqués aux étapes planifiées", async ({
  page,
}) => {
  await seed(page, { date: parisDay(40) });
  await page.goto("/calendar/settings");
  await waitForReady(page);
  const instagram = page.getByLabel("Heures préférées, Instagram");
  await instagram.fill("09:15");
  await instagram.blur();
  await page.getByLabel("Rappel des étapes ajoutées au calendrier").selectOption("none");
  // Réglages enregistrés dans la table `meta`.
  await expect.poll(() => idbDump(page)).toContain('"preferredTimes":{"instagram":["09:15"]}');
  expect(await idbDump(page)).toContain('"campaignReminders":[]');
  await page.reload();
  await waitForReady(page);
  await expect(page.getByLabel("Heures préférées, Instagram")).toHaveValue("09:15");

  await createCampaign(page);
  const announce = page.getByRole("listitem", { name: /^Annonce officielle/ });
  await announce.getByRole("button", { name: "Planifier" }).click();
  await expect(page.getByText(/1 étape ajoutée au calendrier/)).toBeVisible();
  const data = JSON.parse(await idbDump(page)) as {
    calendarItems: { scheduledAt?: string }[];
    reminders: unknown[];
  };
  const time = new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  }).format(new Date(data.calendarItems[0]!.scheduledAt!));
  expect(time).toBe("09:15");
  expect(data.reminders).toEqual([]);
});
