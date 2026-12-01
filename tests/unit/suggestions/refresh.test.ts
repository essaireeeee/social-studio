import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { toUtcIso } from "@/lib/calendar/time";
import type { DexieRepository } from "@/lib/database/dexie-repository";
import { dismissSuggestion, planSuggestion, snoozeSuggestion } from "@/lib/suggestions/actions";
import { loadSuggestionInput, refreshSuggestions } from "@/lib/suggestions/refresh";
import { SettingsSchema } from "@/types/domain";
import { SuggestionSchema } from "@/types/v2";
import { createTestRepository, disposeRepository } from "../../fixtures/entities";
import { at, day, event, fighter, NOW, TZ, wording } from "./fixtures";

let repository: DexieRepository;
beforeEach(async () => {
  repository = createTestRepository();
  const dupont = fighter("Jean", "Dupont");
  const martin = fighter("Paul", "Martin");
  await repository.fighters.bulkPut([dupont, martin]);
  await repository.events.put(
    event({
      date: day(12),
      fightCard: [{ fighterAId: dupont.id, fighterBId: martin.id, position: "main" }],
    }),
  );
  await repository.wordings.bulkPut([
    wording({ date: at(-40), fighterIds: [dupont.id] }),
    wording({ date: at(-3), fighterIds: [martin.id] }),
  ]);
});
afterEach(async () => {
  await disposeRepository(repository);
});

const refresh = async (now: Date) =>
  refreshSuggestions(repository, await loadSuggestionInput(repository, now));
const spotlight = async () =>
  (await repository.suggestions.list()).find((s) => s.kind === "fighter_spotlight")!;
const DAY = 86_400_000;

describe("recalcul et actions", () => {
  it("écrit des suggestions valides au schéma, chacune avec au moins une source", async () => {
    expect(await refresh(NOW)).toBeGreaterThan(0);
    const stored = await repository.suggestions.list();
    for (const s of stored) {
      expect(SuggestionSchema.safeParse(s).success).toBe(true);
      expect(s.sources.length).toBeGreaterThan(0);
    }
    expect((await spotlight()).why).toBe(
      "Combat dans 12 jours. Aucun post sur Jean Dupont depuis 40 jours.",
    );
  });

  it("ignorée aujourd'hui, absente le lendemain", async () => {
    await refresh(NOW);
    await dismissSuggestion(repository, await spotlight(), "not_relevant", NOW);
    await refresh(new Date(NOW.getTime() + DAY));
    const open = (await repository.suggestions.list()).filter(
      (s) => s.kind === "fighter_spotlight" && s.status !== "dismissed",
    );
    expect(open).toHaveLength(0);
  });

  it("Planifier : élément « idée » du calendrier à la date suggérée, suggestion acceptée", async () => {
    await refresh(NOW);
    const s = await spotlight();
    const prefs = SettingsSchema.parse({}).calendar;
    const item = await planSuggestion(repository, s, { now: NOW, prefs });
    expect(item).toMatchObject({
      type: "post",
      status: "idea",
      categoryId: "daily_fighter_intro",
      scheduledAt: toUtcIso(day(0), "18:30", TZ),
    });
    expect(item.fighterIds).toEqual([s.sources[0]!.id]);
    expect((await repository.suggestions.get(s.id))!.status).toBe("accepted");
    // Une fois planifiée, l'idée n'est plus proposée.
    await refresh(NOW);
    expect((await repository.suggestions.get(s.id))!.status).toBe("accepted");
  });

  it("Plus tard : reportée jusqu'à demain, puis de retour", async () => {
    await refresh(NOW);
    const until = await snoozeSuggestion(repository, await spotlight(), "tomorrow", {
      now: NOW,
      timeZone: TZ,
    });
    expect(until).toBe(day(1));
    await refresh(NOW);
    expect((await spotlight()).status).toBe("snoozed");
    await refresh(new Date(NOW.getTime() + DAY));
    expect((await spotlight()).status).toBe("new");
  });
});
