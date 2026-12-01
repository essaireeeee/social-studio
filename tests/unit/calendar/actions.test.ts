import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  applyEdit,
  markItemPublished,
  remindersOf,
  restoreSnapshot,
  saveItem,
} from "@/lib/calendar/actions";
import { editItem } from "@/lib/calendar/edit";
import { runTick, tickMessages } from "@/lib/calendar/scheduler";
import { toUtcIso } from "@/lib/calendar/time";
import type { DexieRepository } from "@/lib/database/dexie-repository";
import { createTestRepository, disposeRepository } from "../../fixtures/entities";
import { id, item, NOW, TZ } from "./fixtures";

let repository: DexieRepository;
beforeEach(() => {
  repository = createTestRepository();
});
afterEach(async () => {
  await disposeRepository(repository);
});

describe("écritures du calendrier", () => {
  it("enregistre un élément et ses rappels, les recalcule au déplacement, annule", async () => {
    const post = item();
    await saveItem(repository, post, { offsets: [-60], now: NOW, timeZone: TZ });
    const [reminder] = await remindersOf(repository, post.id);
    expect(reminder!.fireAt).toBe(toUtcIso("2026-12-04", "17:00", TZ));

    const moved = toUtcIso("2026-12-05", "20:00", TZ);
    const snapshot = await applyEdit(
      repository,
      editItem(post, { scheduledAt: moved }, { scope: "all", now: NOW, timeZone: TZ, makeId: id }),
      { now: NOW, timeZone: TZ },
    );
    expect((await repository.calendarItems.get(post.id))!.scheduledAt).toBe(moved);
    expect((await remindersOf(repository, post.id))[0]!.fireAt).toBe(
      toUtcIso("2026-12-05", "19:00", TZ),
    );

    await restoreSnapshot(repository, snapshot);
    expect((await repository.calendarItems.get(post.id))!.scheduledAt).toBe(post.scheduledAt);
    expect((await remindersOf(repository, post.id))[0]!.fireAt).toBe(reminder!.fireAt);
  });

  it("occurrence détachée : garde les rappels de la série", async () => {
    const series = item({
      scheduledAt: toUtcIso("2026-11-30", "18:00", TZ),
      rrule: "FREQ=WEEKLY;BYDAY=MO",
    });
    await saveItem(repository, series, { offsets: [-15], now: NOW, timeZone: TZ });
    const result = editItem(
      series,
      { scheduledAt: toUtcIso("2026-12-08", "18:00", TZ) },
      {
        scope: "this",
        occurrence: "2026-12-07",
        occurrenceIso: toUtcIso("2026-12-07", "18:00", TZ),
        now: NOW,
        timeZone: TZ,
        makeId: id,
      },
    );
    const snapshot = await applyEdit(repository, result, { now: NOW, timeZone: TZ });
    const detached = result.created[0]!;
    expect((await remindersOf(repository, detached.id)).map((r) => r.offsetMinutes)).toEqual([-15]);
    await restoreSnapshot(repository, snapshot);
    expect(await repository.calendarItems.get(detached.id)).toBeUndefined();
    expect(await remindersOf(repository, detached.id)).toEqual([]);
  });

  it("marquer publié : statut, rappels classés, publication dans la bibliothèque", async () => {
    const post = item({
      mode: "live",
      categoryId: "live_ko",
      finalText: "Karim Fictif l'emporte par KO.",
    });
    await saveItem(repository, post, { offsets: [-60], now: NOW, timeZone: TZ });
    const outcome = await markItemPublished(
      repository,
      post,
      { publishedAt: toUtcIso("2026-12-04", "18:05", TZ), url: "https://www.instagram.com/p/abc/" },
      NOW,
    );
    expect(outcome.item.status).toBe("published");
    const wording = await repository.wordings.get(outcome.wordingId!);
    expect(wording).toMatchObject({
      status: "published",
      instagramUrl: "https://www.instagram.com/p/abc/",
    });
    expect((await remindersOf(repository, post.id)).every((r) => r.dismissedAt)).toBe(true);
    // Une seconde déclaration ne crée pas de doublon.
    const again = await markItemPublished(
      repository,
      { ...post, id: id() },
      { publishedAt: NOW.toISOString() },
      NOW,
    );
    expect(again.wordingId).toBeUndefined();
    expect(again.note).toMatch(/Déjà dans la bibliothèque/);
    const bare = await markItemPublished(
      repository,
      item({ finalText: undefined }),
      { publishedAt: NOW.toISOString() },
      NOW,
    );
    expect(bare.note).toMatch(/Aucun texte/);
  });
});

describe("planificateur", () => {
  it("rappel échu pendant l'absence : affiché au retour, une seule fois ; posts manqués", async () => {
    const soon = item({ title: "Présentation de Karim Fictif" });
    const other = item({ title: "Billetterie", scheduledAt: toUtcIso("2026-12-04", "18:30", TZ) });
    const past = item({ title: "Annonce", scheduledAt: toUtcIso("2026-12-02", "18:00", TZ) });
    for (const p of [soon, other, past])
      await saveItem(repository, p, { offsets: [-60], now: NOW, timeZone: TZ });

    const back = new Date(toUtcIso("2026-12-04", "17:45", TZ));
    const result = await runTick(repository, { now: back, timeZone: TZ, first: true });
    expect(result.fired.map((f) => f.item.title).sort()).toEqual([
      "Billetterie",
      "Présentation de Karim Fictif",
    ]);
    expect(result.missed.map((m) => m.title)).toEqual(["Annonce"]);
    expect(tickMessages(result, "2026-12-04", TZ)).toEqual([
      "2 rappels pendant votre absence",
      "1 post prévu n'a pas été marqué comme publié",
    ]);
    const again = await runTick(repository, { now: back, timeZone: TZ, first: false });
    expect(again.fired).toHaveLength(0);
  });

  it("bannière d'un rappel : titre et heure", async () => {
    const post = item({ title: "Présentation de Karim Fictif" });
    await saveItem(repository, post, { offsets: [-60], now: NOW, timeZone: TZ });
    const at = new Date(toUtcIso("2026-12-04", "17:00", TZ));
    const result = await runTick(repository, { now: at, timeZone: TZ, first: false });
    expect(tickMessages(result, "2026-12-04", TZ)).toEqual([
      "Rappel : Présentation de Karim Fictif, aujourd'hui 18 h",
    ]);
  });
});
