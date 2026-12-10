import { expect, test } from "@playwright/test";
import { idbPut, waitForReady } from "../helpers";
import { freshStart } from "./steps";
import { DUPONT, EVENT_14, MARTIN, db, mainEventFixtures, parisDay } from "./steps-v2";

const noon = (offset: number) => `${parisDay(offset)}T11:00:00.000Z`;
const wording = (n: number, patch: Record<string, unknown>) => ({
  id: `cccccccc-0000-4000-8000-${String(n).padStart(12, "0")}`,
  text: `Publication réelle ${n}.`,
  textNormalized: `publication reelle ${n}.`,
  contentHash: String(n).padStart(64, "0"),
  mode: "daily",
  categoryId: "daily_sport_news",
  platform: "instagram",
  fighterIds: [],
  hashtags: [],
  emojis: [],
  tags: [],
  status: "published",
  source: "manual",
  isDemo: false,
  isReference: true,
  createdAt: noon(-60),
  updatedAt: noon(-60),
  ...patch,
});

test("25. Écran Idées avec fixtures : suggestions attendues, Planifier puis Ignorer", async ({
  page,
}) => {
  await freshStart(page);
  // HEXAGONE MMA 14 dans 12 jours ; dernier post sur Jean Dupont il y a 40 jours.
  const fixtures = mainEventFixtures(parisDay(12));
  await idbPut(page, "fighters", fixtures.fighters);
  await idbPut(page, "events", fixtures.events);
  await idbPut(page, "wordings", [
    wording(1, { date: noon(-40), fighterIds: [DUPONT], categoryId: "daily_fighter_intro" }),
    wording(2, { date: noon(-3), fighterIds: [MARTIN] }),
  ]);
  await page.goto("/ideas");
  await waitForReady(page);

  const card = (kind: string) => page.locator(`[data-testid="suggestion"][data-kind="${kind}"]`);
  await expect(card("fighter_spotlight")).toContainText(
    "Combat dans 12 jours. Aucun post sur Jean Dupont depuis 40 jours.",
  );
  await expect(
    card("fighter_spotlight").getByRole("link", { name: "HEXAGONE MMA 14" }),
  ).toHaveAttribute("href", `/events?id=${EVENT_14}`);
  await expect(card("upcoming_event")).toContainText(
    "HEXAGONE MMA 14 dans 12 jours : aucun post sur l'événement enregistré.",
  );

  // Planifier (menu « Plus d'actions » depuis R6) : idée datée dans le calendrier ; la carte quitte la liste.
  await card("upcoming_event").getByRole("button", { name: "Plus d'actions" }).click();
  await page.getByRole("menuitem", { name: "Planifier" }).click();
  await expect(page.getByText(/Idée ajoutée au calendrier/)).toBeVisible();
  await expect(card("upcoming_event")).toHaveCount(0);

  // Ignorer, motif « Déjà fait ».
  await card("fighter_spotlight").getByRole("button", { name: "Plus d'actions" }).click();
  await page.getByRole("menuitem", { name: "Ignorer" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Déjà fait" }).click();
  await expect(card("fighter_spotlight")).toHaveCount(0);

  const data = await db<{
    calendarItems: { status: string; eventId?: string }[];
    suggestions: { kind: string; status: string; dismissReason?: string }[];
  }>(page);
  expect(data.calendarItems).toEqual([
    expect.objectContaining({ status: "idea", eventId: EVENT_14 }),
  ]);
  expect(data.suggestions).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ kind: "upcoming_event", status: "accepted" }),
      expect.objectContaining({
        kind: "fighter_spotlight",
        status: "dismissed",
        dismissReason: "done",
      }),
    ]),
  );
  // Après rechargement, aucune des deux ne revient.
  await page.reload();
  await waitForReady(page);
  await expect(page.getByTestId("ideas-status")).toHaveText(/^Mis à jour à/);
  await expect(card("upcoming_event")).toHaveCount(0);
  await expect(card("fighter_spotlight")).toHaveCount(0);
});
