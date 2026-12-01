/** Étapes partagées des scénarios de recette V2 (section 10.2 de PROMPT_V2.md). */
import { expect, type Page } from "@playwright/test";
import { idbDump } from "../helpers";

export const TZ = "Europe/Paris";
export const DAY = 86_400_000;

/** Jour de Paris décalé de `offset` jours (« 2026-12-03 »). */
export const parisDay = (offset = 0) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(Date.now() + offset * DAY));

/** Jour « AAAA-MM-JJ » décalé de `days` jours. */
export function dayPlus(day: string, days: number): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Contenu d'IndexedDB, lu en objet. */
export async function db<T>(page: Page): Promise<T> {
  return JSON.parse(await idbDump(page)) as T;
}

/** LIVE SHOW, KO / TKO, Karim Fictif bat Tom Essai, au clavier (Studio ouvert, écran large). */
export async function generateLiveKo(page: Page): Promise<void> {
  await page.keyboard.press("2");
  await page.keyboard.type("Karim Fictif");
  await page.keyboard.press("Tab");
  await page.keyboard.type("Tom Essai");
  await page.keyboard.press("Control+Enter");
  await expect(page.getByRole("article", { name: /Variante 1/ })).toBeVisible();
}

/** Vue du calendrier (Jour, Semaine, Mois, Agenda). */
export async function calendarView(page: Page, name: string): Promise<void> {
  await page.getByRole("radio", { name, exact: true }).click();
  await expect(page.getByRole("radio", { name, exact: true })).toHaveAttribute(
    "aria-checked",
    "true",
  );
}

/** L'élément est visible dans la vue courante, quitte à passer à la période suivante. */
export async function expectCalendarEntry(page: Page, title: string): Promise<void> {
  const entry = page.getByTestId("calendar-entry").filter({ hasText: title });
  if ((await entry.count()) === 0)
    await page.getByRole("button", { name: "Période suivante" }).click();
  await expect(entry.first()).toBeVisible();
}

/** Deux combattants et HEXAGONE MMA 14 avec leur main event pour le titre. */
export const DUPONT = "aaaaaaaa-0000-4000-8000-000000000001";
export const MARTIN = "aaaaaaaa-0000-4000-8000-000000000002";
export const EVENT_14 = "bbbbbbbb-0000-4000-8000-000000000001";

export function mainEventFixtures(eventDay: string, weighIn?: string) {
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
  return {
    fighters: [fighter(DUPONT, "Jean", "Dupont"), fighter(MARTIN, "Paul", "Martin")],
    events: [
      {
        id: EVENT_14,
        name: "HEXAGONE MMA",
        number: 14,
        date: eventDay,
        city: "Paris",
        venue: "Le Dôme",
        links: [],
        broadcasters: [],
        confirmedSchedule: false,
        fightCard: [{ fighterAId: DUPONT, fighterBId: MARTIN, position: "main", title: true }],
        milestones: weighIn ? [{ type: "weigh_in", date: weighIn, confirmed: true }] : [],
        updatedAt: now,
      },
    ],
  };
}
