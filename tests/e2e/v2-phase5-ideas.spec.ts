/**
 * V2-5 : onglet Idées (section 9 de PROMPT_V2.md). Données écrites dans IndexedDB, flux RSS
 * servi par interception de `/api/news/fetch` (la route refuse les adresses locales).
 */
import { expect, test, type Page } from "@playwright/test";
import { idbDump, idbPut, resetStorage, waitForReady } from "./helpers";

test.beforeEach(async () => {
  await resetStorage();
});

const TZ = "Europe/Paris";
const DAY = 86_400_000;
const parisDay = (offsetDays = 0, base = Date.now()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(base + offsetDays * DAY));
const noon = (offsetDays: number) => `${parisDay(offsetDays)}T11:00:00.000Z`;
const DUPONT = "aaaaaaaa-0000-4000-8000-000000000001";
const MARTIN = "aaaaaaaa-0000-4000-8000-000000000002";
const EVENT = "bbbbbbbb-0000-4000-8000-000000000001";
const now = new Date().toISOString();

let n = 0;
const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
function wording(patch: Record<string, unknown>) {
  n += 1;
  const text = (patch.text as string | undefined) ?? `Publication réelle numéro ${n}.`;
  return {
    id: `cccccccc-0000-4000-8000-${String(n).padStart(12, "0")}`,
    text,
    textNormalized: normalize(text),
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
    createdAt: now,
    updatedAt: now,
    ...patch,
  };
}

/** Deux combattants, un événement dans 12 jours, un post sur Dupont il y a 40 jours. */
async function seed(page: Page, extra: Record<string, unknown>[] = []) {
  await page.goto("/ideas");
  await waitForReady(page);
  const fighter = (id: string, firstName: string, lastName: string) => ({
    id,
    firstName,
    lastName,
    fightHistory: [],
    updatedAt: now,
  });
  await idbPut(page, "fighters", [
    fighter(DUPONT, "Jean", "Dupont"),
    fighter(MARTIN, "Paul", "Martin"),
  ]);
  await idbPut(page, "events", [
    {
      id: EVENT,
      name: "HEXAGONE MMA",
      number: 14,
      date: parisDay(12),
      city: "Paris",
      links: [],
      broadcasters: [],
      confirmedSchedule: false,
      fightCard: [{ fighterAId: DUPONT, fighterBId: MARTIN, position: "main" }],
      milestones: [],
      updatedAt: now,
    },
  ]);
  await idbPut(page, "wordings", [
    wording({ date: noon(-40), fighterIds: [DUPONT], categoryId: "daily_fighter_intro" }),
    wording({ date: noon(-3), fighterIds: [MARTIN] }),
    ...extra,
  ]);
}

const card = (page: Page, kind: string) =>
  page.locator(`[data-testid="suggestion"][data-kind="${kind}"]`);

test("sans donnée réelle : écran vide explicatif, aucune idée tirée des exemples fictifs", async ({
  page,
}) => {
  await page.goto("/ideas");
  await waitForReady(page);
  await expect(page.getByText("Pas encore de données réelles")).toBeVisible();
  await expect(page.getByTestId("suggestion")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Importer mes derniers posts" }).first(),
  ).toHaveAttribute("href", "/library?import=instagram");
  await page.goto("/");
  await waitForReady(page);
  await expect(page.getByRole("heading", { name: "3 idées pour aujourd'hui" })).toHaveCount(0);
});

test("événement dans 12 jours, combattant sans post depuis 40 jours : fighter_spotlight avec ses deux sources", async ({
  page,
}) => {
  await seed(page);
  await page.goto("/ideas");
  await waitForReady(page);
  const spotlight = card(page, "fighter_spotlight");
  await expect(spotlight).toHaveCount(1);
  await expect(spotlight).toContainText("Présenter Jean Dupont avant HEXAGONE MMA 14");
  await expect(spotlight).toContainText(
    "Combat dans 12 jours. Aucun post sur Jean Dupont depuis 40 jours.",
  );
  const sources = spotlight.getByRole("list", { name: "Sources" });
  await expect(sources.getByRole("link", { name: "Jean Dupont" })).toHaveAttribute(
    "href",
    `/fighters?id=${DUPONT}`,
  );
  await expect(sources.getByRole("link", { name: "HEXAGONE MMA 14" })).toHaveAttribute(
    "href",
    `/events?id=${EVENT}`,
  );
  await expect(page.getByTestId("ideas-status")).toHaveText(
    /^Mis à jour à \d{2}:\d{2} · \d+ suggestions?$/,
  );
  await expect(page.getByText("Dernière publication enregistrée : il y a 3 jours.")).toBeVisible();

  // Accueil : bloc « 3 idées pour aujourd'hui ».
  await page.goto("/");
  await waitForReady(page);
  await expect(page.getByRole("list", { name: "Idées du jour" })).toContainText("Jean Dupont");

  // Refonte R6 : une action visible par carte (Rédiger, contour neutre), le reste dans le menu.
  await page.goto("/ideas");
  await waitForReady(page);
  const buttons = card(page, "fighter_spotlight").getByRole("button");
  await expect(buttons).toHaveCount(2);
  await expect(buttons.first()).toHaveAccessibleName("Rédiger");
  await expect(buttons.last()).toHaveAccessibleName("Plus d'actions");
  await buttons.last().click();
  await expect(page.getByRole("menuitem")).toHaveText(["Planifier", "Plus tard…", "Ignorer…"]);
  await page.keyboard.press("Escape");

  // Rédiger : Studio pré-rempli, la suggestion est acceptée.
  await card(page, "fighter_spotlight").getByRole("button", { name: "Rédiger" }).click();
  await expect(page).toHaveURL(/\/studio$/);
  await expect(page.getByLabel("Combattant", { exact: true })).toHaveValue("Jean Dupont");
  await page.goto("/ideas");
  await waitForReady(page);
  await expect(card(page, "fighter_spotlight")).toHaveCount(0);
});

test("Planifier puis Ignorer ; une idée ignorée ne revient pas le lendemain", async ({ page }) => {
  await seed(page);
  await page.goto("/ideas");
  await waitForReady(page);
  // Planifier (menu « Plus d'actions » depuis R6) : élément « idée » du calendrier à la date suggérée.
  await card(page, "upcoming_event").getByRole("button", { name: "Plus d'actions" }).click();
  await page.getByRole("menuitem", { name: "Planifier" }).click();
  await expect(page.getByText(/Idée ajoutée au calendrier : aujourd'hui\./)).toBeVisible();
  await expect(card(page, "upcoming_event")).toHaveCount(0);
  const data = JSON.parse(await idbDump(page)) as {
    calendarItems: { status: string; categoryId: string; eventId: string }[];
  };
  expect(data.calendarItems).toEqual([
    expect.objectContaining({
      status: "idea",
      categoryId: "daily_event_announce",
      eventId: EVENT,
    }),
  ]);

  // Ignorer, avec un motif.
  const spotlight = card(page, "fighter_spotlight");
  await spotlight.getByRole("button", { name: "Plus d'actions" }).click();
  await page.getByRole("menuitem", { name: "Ignorer" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Pas pertinent" }).click();
  await expect(spotlight).toHaveCount(0);

  // Le lendemain : toujours absente, alors que rien n'a changé dans les données.
  await page.clock.setFixedTime(new Date(Date.now() + DAY));
  await page.reload();
  await waitForReady(page);
  await expect(page.getByTestId("ideas-status")).toHaveText(/^Mis à jour à/);
  await expect(card(page, "fighter_spotlight")).toHaveCount(0);
  const stored = JSON.parse(await idbDump(page)) as {
    suggestions: { kind: string; status: string; dismissReason?: string }[];
  };
  expect(stored.suggestions.filter((s) => s.kind === "fighter_spotlight")).toEqual([
    expect.objectContaining({ status: "dismissed", dismissReason: "not_relevant" }),
  ]);
});

test("top_performer absent sous 8 posts mesurés, présent au 8e (statistiques saisies dans la bibliothèque)", async ({
  page,
}) => {
  const faceoffs = Array.from({ length: 8 }, (_, i) =>
    wording({ date: noon(-10 - i), categoryId: "daily_faceoff", text: `Face-off numéro ${i}.` }),
  );
  const others = Array.from({ length: 8 }, (_, i) => wording({ date: noon(-30 - i) }));
  await seed(page, [...faceoffs, ...others]);
  const stat = (w: { id: string }, likes: number, i: number) => ({
    id: `dddddddd-0000-4000-8000-${String(i).padStart(12, "0")}`,
    wordingId: w.id,
    recordedAt: now,
    likes,
    origin: "manual",
  });
  await idbPut(page, "engagement", [
    ...faceoffs.slice(0, 7).map((w, i) => stat(w, 900, i)),
    ...others.map((w, i) => stat(w, 300, 100 + i)),
  ]);
  await page.goto("/ideas");
  await waitForReady(page);
  await expect(page.getByTestId("ideas-status")).toHaveText(/^Mis à jour à/);
  await expect(card(page, "top_performer")).toHaveCount(0);

  // 8e relevé, saisi depuis la bibliothèque.
  await page.goto(`/library?id=${faceoffs[7]!.id}`);
  await waitForReady(page);
  await expect(page.getByRole("dialog")).toContainText("Face-off numéro 7.");
  await page.keyboard.press("Escape");
  await page.getByRole("searchbox", { name: "Rechercher" }).fill("« Face-off numéro 7 »");
  await expect(page.getByTestId("library-count")).toHaveText(/^1 publication/);
  await page.getByRole("button", { name: "Actions de la publication" }).first().click();
  await page.getByRole("menuitem", { name: "Statistiques" }).click();
  await page.getByLabel("J'aime").fill("950");
  await page.getByRole("button", { name: "Enregistrer le relevé" }).click();
  await expect(page.getByText("Relevé enregistré")).toBeVisible();

  await page.goto("/ideas");
  await waitForReady(page);
  await expect(card(page, "top_performer")).toContainText(
    "Vos posts « Face-off » font 1,5× la médiane des likes (8 posts mesurés).",
  );
});

test("flux RSS : nom complet → news_mention avec lien ; prénom seul → rien", async ({ page }) => {
  const article = "https://media.example.com/dupont-signe";
  await page.route("**/api/news/fetch", (route) =>
    route.fulfill({
      json: {
        results: [
          {
            id: "source-test",
            ok: true,
            items: [
              { title: "Jean Dupont signe pour le main event", link: article, publishedAt: now },
              {
                title: "Jean se prépare à Paris",
                link: "https://media.example.com/jean",
                publishedAt: now,
              },
            ],
          },
        ],
      },
    }),
  );
  await seed(page);
  // Source ajoutée depuis Paramètres > Sources d'actualité, puis testée.
  await page.goto("/settings/news");
  await waitForReady(page);
  await page.getByLabel("Nom du média").fill("MMA Actu");
  await page.getByLabel("Adresse du flux").fill("https://media.example.com/rss");
  await page.getByRole("button", { name: "Ajouter" }).click();
  const row = page.getByRole("listitem", { name: "MMA Actu" });
  await expect(row).toBeVisible();
  // L'identifiant de la source vient de l'application : la réponse interceptée l'adopte.
  const dump = JSON.parse(await idbDump(page)) as { newsSources: { id: string }[] };
  const sourceId = dump.newsSources[0]!.id;
  await page.unroute("**/api/news/fetch");
  await page.route("**/api/news/fetch", (route) =>
    route.fulfill({
      json: {
        results: [
          {
            id: sourceId,
            ok: true,
            items: [
              { title: "Jean Dupont signe pour le main event", link: article, publishedAt: now },
              {
                title: "Jean se prépare à Paris",
                link: "https://media.example.com/jean",
                publishedAt: now,
              },
            ],
          },
        ],
      },
    }),
  );
  await row.getByRole("button", { name: "Tester" }).click();
  await expect(page.getByText("MMA Actu : 2 articles lus, 1 citant la base.")).toBeVisible();

  await page.goto("/ideas");
  await waitForReady(page);
  const news = card(page, "news_mention");
  await expect(news).toHaveCount(1);
  await expect(news).toContainText("MMA Actu cite Jean Dupont : relais presse possible.");
  await expect(
    news.getByRole("link", { name: /Jean Dupont signe pour le main event/ }),
  ).toHaveAttribute("href", article);
  const stored = JSON.parse(await idbDump(page)) as { newsItems: { url: string }[] };
  expect(stored.newsItems.map((i) => i.url)).toEqual([article]);
});
