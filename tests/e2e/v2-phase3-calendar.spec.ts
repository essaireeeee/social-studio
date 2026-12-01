/**
 * V2-3 : calendrier éditorial et rappels (section 7 de PROMPT_V2.md).
 */
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import ICAL from "ical.js";
import { idbDump, idbPut, resetStorage, waitForReady } from "./helpers";

test.beforeEach(async () => {
  await resetStorage();
});

const TZ = "Europe/Paris";
const parisDay = (offsetDays = 0) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(
    new Date(Date.now() + offsetDays * 86_400_000),
  );
/** Instant UTC d'une heure de Paris (décalage lu par Intl, été comme hiver). */
function parisInstant(day: string, time: string): string {
  const guess = new Date(`${day}T${time}:00Z`);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(guess);
  const [h, m] = parts.split(":").map(Number) as [number, number];
  const [th, tm] = time.split(":").map(Number) as [number, number];
  return new Date(guess.getTime() - (h * 60 + m - (th * 60 + tm)) * 60_000).toISOString();
}

type Dump = {
  calendarItems: { id: string; title: string; scheduledAt?: string }[];
  reminders: { fireAt: string; calendarItemId: string }[];
};
const dump = async (page: Page) => JSON.parse(await idbDump(page)) as Dump;

async function view(page: Page, name: string) {
  await page.getByRole("radio", { name, exact: true }).click();
  await expect(page.getByRole("radio", { name, exact: true })).toHaveAttribute(
    "aria-checked",
    "true",
  );
}

/** L'élément est visible dans la vue courante, quitte à passer à la période suivante. */
async function expectEntry(page: Page, title: string) {
  const entry = page.getByTestId("calendar-entry").filter({ hasText: title });
  if ((await entry.count()) === 0)
    await page.getByRole("button", { name: "Période suivante" }).click();
  await expect(entry.first()).toBeVisible();
}

async function newPost(page: Page, title: string, day: string, time = "18:00") {
  await page.getByRole("button", { name: "Nouvel élément" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Titre").fill(title);
  await dialog.getByLabel("Date").fill(day);
  await dialog.getByLabel("Heure").fill(time);
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(dialog).toBeHidden();
}

test("planifier depuis le Studio, demain 18 h, rappel 1 h avant : visible dans les quatre vues après rechargement", async ({
  page,
}) => {
  await page.goto("/studio?mode=live");
  await waitForReady(page);
  await page.keyboard.press("2");
  await page.keyboard.type("Karim Fictif");
  await page.keyboard.press("Tab");
  await page.keyboard.type("Tom Essai");
  await page.keyboard.press("Control+Enter");
  const card = page.getByRole("article", { name: /Variante 1/ });
  await card.getByRole("button", { name: "Valider", exact: true }).click();
  // La bannière de validation propose de planifier.
  await page.getByRole("button", { name: "Planifier" }).first().click();
  const sheet = page.getByRole("dialog", { name: "Planifier" });
  await expect(sheet.getByLabel("Date")).toHaveValue(parisDay(1));
  await expect(sheet.getByLabel("Heure")).toHaveValue("18:00");
  await expect(sheet.getByRole("button", { name: "1 h avant" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await sheet.getByRole("button", { name: "Planifier", exact: true }).click();
  await expect(page.getByText("Planifié : demain 18 h.")).toBeVisible();

  const data = await dump(page);
  const item = data.calendarItems.find((i) => i.title.startsWith("KO / TKO"))!;
  expect(item.scheduledAt).toBe(parisInstant(parisDay(1), "18:00"));
  expect(data.reminders.map((r) => r.fireAt)).toEqual([parisInstant(parisDay(1), "17:00")]);

  await page.goto("/calendar");
  await waitForReady(page);
  await page.reload();
  await waitForReady(page);
  for (const name of ["Agenda", "Mois", "Semaine", "Jour"]) {
    await view(page, name);
    await page.getByRole("button", { name: "Aujourd'hui", exact: true }).click();
    await expectEntry(page, "KO / TKO");
  }

  // Fiche : texte validé, badge de l'Atelier, export .ics avec alarme.
  await page.getByTestId("calendar-entry").first().click();
  const itemSheet = page.getByRole("dialog");
  await expect(itemSheet.getByTestId("item-french-badge")).toHaveText("Français : 0 faute");
  await expect(itemSheet.getByRole("button", { name: "Prêt" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const download = page.waitForEvent("download");
  await itemSheet.getByRole("button", { name: "Ajouter à mon calendrier" }).click();
  const file = await (await download).path();
  const calendar = new ICAL.Component(ICAL.parse(await readFile(file, "utf8")));
  const vevent = calendar.getFirstSubcomponent("vevent")!;
  expect(String(vevent.getFirstPropertyValue("uid"))).toBe(`${item.id}@hexagone-social-studio`);
  expect(String(vevent.getFirstPropertyValue("description"))).toContain("Karim Fictif");
  const alarm = vevent.getFirstSubcomponent("valarm")!;
  expect((alarm.getFirstPropertyValue("trigger") as ICAL.Duration).toSeconds()).toBe(-3600);

  // Le Studio montre la date de programmation dans l'Historique.
  await page.goto("/history");
  await waitForReady(page);
  await expect(page.locator("table").getByText(/Planifié le/)).toBeVisible();
});

test("rappel échu pendant que l'onglet est en arrière-plan : affiché au retour, pastille de l'onglet", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/calendar");
  await waitForReady(page);
  const now = Date.now();
  const itemId = "11111111-1111-4111-8111-111111111111";
  await idbPut(page, "calendarItems", [
    {
      id: itemId,
      type: "post",
      status: "ready",
      title: "Présentation de Karim Fictif",
      scheduledAt: new Date(now + 60 * 60_000).toISOString(),
      allDay: false,
      platforms: ["instagram"],
      fighterIds: [],
      createdAt: new Date(now).toISOString(),
      updatedAt: new Date(now).toISOString(),
    },
  ]);
  await idbPut(page, "reminders", [
    {
      id: "22222222-2222-4222-8222-222222222222",
      calendarItemId: itemId,
      offsetMinutes: -60,
      fireAt: new Date(now + 8000).toISOString(),
      channels: ["in_app"],
    },
  ]);
  // Écritures directes dans IndexedDB : l'application les lit au rechargement.
  await page.reload();
  await waitForReady(page);
  await expect(page.getByTestId("calendar-entry")).toHaveCount(1);
  const setVisibility = (state: "hidden" | "visible") =>
    page.evaluate((value) => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => value });
      document.dispatchEvent(new Event("visibilitychange"));
    }, state);
  // Onglet en arrière-plan pendant que le rappel arrive à échéance, puis retour.
  await setVisibility("hidden");
  await page.waitForTimeout(Math.max(0, now + 8500 - Date.now()));
  await expect(page.getByText(/Rappel : Présentation/)).toHaveCount(0);
  await setVisibility("visible");
  await expect(page.getByText(/Rappel : Présentation de Karim Fictif/).first()).toBeVisible({
    timeout: 5000,
  });
  const tab = page
    .getByRole("navigation", { name: "Onglets" })
    .getByRole("link", { name: /Calendrier/ });
  await expect(tab).toContainText("1");
  // « Vu » : la pastille disparaît.
  await page.getByTestId("pending-reminder").getByRole("button", { name: "Vu" }).click();
  await expect(tab).not.toContainText("1");
});

test("glisser-déposer à la souris, annulation, puis au clavier", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/calendar");
  await waitForReady(page);
  const day = parisDay(1);
  await newPost(page, "Billetterie ouverte", day);
  await view(page, "Mois");
  if (day.slice(0, 7) !== parisDay(0).slice(0, 7))
    await page.getByRole("button", { name: "Période suivante" }).click();
  // En vue Mois, l'élément figure dans la grille et dans la liste du jour : on vise la grille.
  const entry = page
    .getByRole("grid", { name: "Mois" })
    .getByTestId("calendar-entry")
    .filter({ hasText: "Billetterie ouverte" });
  await expect(entry).toHaveAttribute("data-entry-day", day);

  // Souris : deux jours plus loin (même semaine ou la suivante).
  const target = page.locator(`[data-day="${dayPlus(day, 7)}"]`);
  const from = (await entry.boundingBox())!;
  const to = (await target.boundingBox())!;
  await page.mouse.move(from.x + 10, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + 30, from.y + 20, { steps: 5 });
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByText(/^Déplacé au /)).toBeVisible();
  await expect(entry).toHaveAttribute("data-entry-day", dayPlus(day, 7));
  await page.getByRole("button", { name: "Annuler" }).first().click();
  await expect(entry).toHaveAttribute("data-entry-day", day);

  // Clavier : Alt + flèche droite, un jour plus tard ; le focus suit l'élément.
  await entry.focus();
  await page.keyboard.press("Alt+ArrowRight");
  await expect(entry).toHaveAttribute("data-entry-day", dayPlus(day, 1));
  await expect(entry).toBeFocused();
  await view(page, "Semaine");
  await page.getByRole("button", { name: "Aujourd'hui", exact: true }).click();
  await expectEntry(page, "Billetterie ouverte");
  await page.getByTestId("calendar-entry").filter({ hasText: "Billetterie ouverte" }).focus();
  await page.keyboard.press("Alt+ArrowDown");
  await expect(page.getByText(/^Déplacé au .* 19 h\.$/)).toBeVisible();
});

test("glisser-déposer au doigt sur iPhone (appui maintenu)", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.goto("/calendar");
  await waitForReady(page);
  const day = parisDay(0);
  await newPost(page, "Face-à-face", day, "20:00");
  await view(page, "Mois");
  const list = () => page.getByRole("region", { name: /^Jour choisi/ });
  const row = list().getByTestId("calendar-entry").filter({ hasText: "Face-à-face" });
  await expect(row).toHaveAttribute("data-entry-day", day);
  const targetDay = dayPlus(day, 7);
  if (targetDay.slice(0, 7) !== day.slice(0, 7))
    test.skip(true, "fin de mois : la case cible est dans le mois suivant");
  const from = (await row.boundingBox())!;
  const to = (await page.locator(`[data-day="${targetDay}"]`).boundingBox())!;
  const cdp = await context.newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x: number, y: number) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
  await touch("touchStart", from.x + 40, from.y + from.height / 2);
  await page.waitForTimeout(400);
  for (let i = 1; i <= 10; i += 1) {
    await touch(
      "touchMove",
      from.x + 40 + ((to.x + to.width / 2 - from.x - 40) * i) / 10,
      from.y + from.height / 2 + ((to.y + to.height / 2 - from.y - from.height / 2) * i) / 10,
    );
  }
  await touch("touchEnd", 0, 0);
  await expect(page.getByText(/^Déplacé au /)).toBeVisible();
  await page.locator(`[data-day="${targetDay}"]`).getByRole("button").first().click();
  await expect(
    list().getByTestId("calendar-entry").filter({ hasText: "Face-à-face" }),
  ).toHaveAttribute("data-entry-day", targetDay);
  await context.close();
});

test("post passé non publié : bannière, « Publié » l'ajoute à la bibliothèque ; lien avec le Studio", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/calendar");
  await waitForReady(page);
  const past = new Date(Date.now() - 2 * 86_400_000).toISOString();
  await idbPut(page, "calendarItems", [
    {
      id: "33333333-3333-4333-8333-333333333333",
      type: "post",
      status: "ready",
      title: "Annonce de la carte",
      scheduledAt: past,
      allDay: false,
      platforms: ["instagram"],
      mode: "daily",
      categoryId: "daily_fight_announce",
      finalText: "La carte complète arrive. Rendez-vous samedi.",
      fighterIds: [],
      createdAt: past,
      updatedAt: past,
    },
  ]);
  await page.reload();
  await waitForReady(page);
  await expect(
    page.getByText("1 post prévu n'a pas été marqué comme publié").first(),
  ).toBeVisible();
  const missed = page.getByTestId("missed-item").filter({ hasText: "Annonce de la carte" });
  await missed.getByRole("button", { name: "Publié" }).click();
  const dialog = page.getByRole("dialog", { name: "Marquer comme publié ?" });
  await dialog.getByLabel(/Lien de la publication/).fill("https://www.instagram.com/p/exemple/");
  await dialog.getByRole("button", { name: "Marquer comme publié" }).click();
  await expect(page.getByText(/Marqué publié/)).toBeVisible();
  await expect(page.getByTestId("missed-item")).toHaveCount(0);
  await page.goto("/library");
  await waitForReady(page);
  await expect(page.getByText("La carte complète arrive.").first()).toBeVisible();

  // Un élément ouvert dans le Studio : bandeau « Pour : … », « Enregistrer dans l'élément ».
  await page.goto("/calendar");
  await waitForReady(page);
  await newPost(page, "Présentation de Tom Essai", parisDay(2), "12:00");
  await view(page, "Agenda");
  await page.getByTestId("calendar-entry").filter({ hasText: "Présentation de Tom Essai" }).click();
  await page.getByRole("button", { name: "Ouvrir dans le Studio" }).click();
  await expect(page).toHaveURL(/\/studio$/);
  await expect(page.getByTestId("calendar-link-banner")).toContainText(
    "Pour : Présentation de Tom Essai",
  );
});

function dayPlus(day: string, days: number): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
