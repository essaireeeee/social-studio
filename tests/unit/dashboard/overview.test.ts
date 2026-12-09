import { describe, expect, it } from "vitest";
import {
  agendaOf,
  campaignCounts,
  chartMetrics,
  engagementSeries,
  pendingValidation,
} from "@/lib/dashboard/overview";
import { MIN_MEASURED_POSTS } from "@/lib/suggestions/rules";
import type { Campaign, Engagement, Reminder } from "@/types/v2";
import { NOW, TZ, at, day, generation, id, item, stats, wording } from "../suggestions/fixtures";

const campaign = (status: Campaign["status"]) => ({ id: id(), status }) as Campaign;

describe("chiffres de l'Accueil", () => {
  it("à valider : brouillons et textes modifiés, jamais les validés ni les publiés", () => {
    const generations = [
      generation({ status: "draft" }),
      generation({ status: "editing" }),
      generation({ status: "validated" }),
      generation({ status: "published" }),
    ];
    expect(pendingValidation(generations)).toBe(2);
    expect(pendingValidation([])).toBe(0);
  });

  it("campagnes : actives et brouillons, sans les terminées ni les archivées", () => {
    const campaigns = ["active", "active", "draft", "done", "archived"].map((s) =>
      campaign(s as Campaign["status"]),
    );
    expect(campaignCounts(campaigns)).toEqual({ active: 2, draft: 1 });
  });

  it("agenda : jour courant dans le fuseau du calendrier, semaine, rappels, retards", () => {
    const today = item({ title: "Aujourd'hui", scheduledAt: at(0) });
    const tomorrow = item({ title: "Demain", scheduledAt: at(1) });
    const later = item({ title: "Dans dix jours", scheduledAt: at(10) });
    const missed = item({ title: "Manqué", scheduledAt: at(-2), status: "missed" });
    const reminder = (patch: Partial<Reminder>) =>
      ({
        id: id(),
        calendarItemId: today.id,
        fireAt: at(0),
        offsetMinutes: -60,
        ...patch,
      }) as Reminder;
    // Affiché et pas vu, affiché puis vu, pas encore affiché.
    const reminders = [
      reminder({ firedAt: at(0) }),
      reminder({ firedAt: at(0), dismissedAt: at(0) }),
      reminder({}),
    ];
    const items = [today, tomorrow, later, missed];
    const agenda = agendaOf({ items, stored: items, reminders, timeZone: TZ }, NOW);
    expect(agenda.today).toBe(day(0));
    expect(agenda.todays.map((e) => e.item.title)).toEqual(["Aujourd'hui"]);
    expect(agenda.week.map((e) => e.item.title)).toEqual(["Demain"]);
    expect(agenda.late).toBe(1);
    expect(agenda.reminders).toBe(1);
  });
});

describe("graphique d'engagement", () => {
  const measured = (count: number, patch = {}) =>
    Array.from({ length: count }, (_, i) => wording({ date: day(-count + i), ...patch }));
  const likes = (posts: ReturnType<typeof measured>) =>
    posts.map((w, i): Engagement => stats(w.id, 100 + i));

  it(`absent sous ${MIN_MEASURED_POSTS} publications mesurées`, () => {
    const posts = measured(MIN_MEASURED_POSTS - 1);
    expect(chartMetrics(posts, likes(posts))).toEqual([]);
  });

  it(`proposé à partir de ${MIN_MEASURED_POSTS}, mesure par mesure`, () => {
    const posts = measured(MIN_MEASURED_POSTS);
    expect(chartMetrics(posts, likes(posts))).toEqual(["likes"]);
  });

  it("ignore les exemples fictifs et les posts non publiés", () => {
    const real = measured(MIN_MEASURED_POSTS - 2);
    const demo = measured(1, { isDemo: true });
    const validated = measured(1, { status: "validated" });
    const all = [...real, ...demo, ...validated];
    expect(chartMetrics(all, likes(all))).toEqual([]);
  });

  it("série : relevé le plus récent, ordre chronologique, dernières publications seulement", () => {
    const posts = measured(30);
    const engagement = [...likes(posts), { ...stats(posts[29]!.id, 7), recordedAt: at(0) }];
    const series = engagementSeries(posts, engagement, "likes", 24);
    expect(series).toHaveLength(24);
    expect(series[0]!.date).toBe(posts[6]!.date);
    expect(series.at(-1)).toMatchObject({ wordingId: posts[29]!.id, value: 7, mode: "daily" });
    for (let i = 1; i < series.length; i += 1) {
      expect(series[i]!.date >= series[i - 1]!.date).toBe(true);
    }
  });

  it("une publication sans date se place à sa date d'enregistrement", () => {
    const dated = wording({ date: day(-3) });
    const undated = wording({ date: undefined, createdAt: at(-5) });
    const series = engagementSeries(
      [dated, undated],
      [stats(dated.id, 1), stats(undated.id, 2)],
      "likes",
    );
    expect(series.map((p) => p.wordingId)).toEqual([undated.id, dated.id]);
  });
});
