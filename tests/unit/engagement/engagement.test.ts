import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { DexieRepository } from "@/lib/database/dexie-repository";
import {
  emptyEngagementForm,
  engagementFormErrors,
  engagementFromForm,
} from "@/lib/engagement/actions";
import { measuredPosts, median } from "@/lib/engagement/stats";
import { createClassifier } from "@/lib/import/classifier";
import { commitImport } from "@/lib/import/commit";
import { parseCsv } from "@/lib/import/csv";
import { buildRows } from "@/lib/import/rows";
import {
  CSV_TEMPLATE,
  needsMapping,
  parseCount,
  recordsFromTable,
  suggestMapping,
} from "@/lib/import/table";
import { createTestRepository, disposeRepository, fixedNow } from "../../fixtures/entities";
import { stats, wording } from "../suggestions/fixtures";

describe("nombres saisis", () => {
  it.each([
    ["1234", 1234],
    ["1 234", 1234],
    ["1.234", 1234],
    ["2,5k", 2500],
    ["12K", 12000],
    ["", undefined],
    ["-3", undefined],
    ["beaucoup", undefined],
    ["1,5", undefined],
  ])("%s → %s", (value, expected) => {
    expect(parseCount(value)).toBe(expected);
  });
});

describe("import CSV avec statistiques", () => {
  let repository: DexieRepository;
  beforeEach(() => {
    repository = createTestRepository();
  });
  afterEach(async () => {
    await disposeRepository(repository);
  });

  it("le modèle CSV contient les colonnes de statistiques et se relit sans correspondance", () => {
    const template = parseCsv(CSV_TEMPLATE);
    expect(template.headers).toEqual(
      expect.arrayContaining(["likes", "nb_commentaires", "vues", "portee", "releve"]),
    );
    expect(needsMapping(template.headers, suggestMapping(template.headers))).toBe(false);
  });

  it("une ligne avec des J'aime crée un relevé « csv » lié à la publication", async () => {
    const table = parseCsv(
      "texte;categorie;date;likes;nb_commentaires;vues;releve\n" +
        '"Face-off de légende ce soir";daily_faceoff;2026-11-20;1 240;35;12k;25/11/2026\n' +
        '"Billetterie ouverte";daily_ticketing;2026-11-21;;;;\n',
    );
    const records = recordsFromTable(table, suggestMapping(table.headers));
    expect(records[0]!.engagement).toEqual({
      likes: 1240,
      comments: 35,
      views: 12000,
      recordedAt: "2026-11-25",
    });
    expect(records[1]!.engagement).toBeUndefined();
    const rows = await buildRows(records, { classify: createClassifier(), library: [] });
    await commitImport(repository, rows, { source: "csv", now: fixedNow() });
    const [face] = (await repository.wordings.list()).filter(
      (w) => w.categoryId === "daily_faceoff",
    );
    const saved = await repository.engagement.list();
    expect(saved).toEqual([
      expect.objectContaining({ wordingId: face!.id, likes: 1240, origin: "csv" }),
    ]);
  });
});

describe("saisie manuelle et posts mesurés", () => {
  it("au moins une mesure, des entiers, une date", () => {
    const form = emptyEngagementForm("2026-12-01");
    expect(engagementFormErrors(form).likes).toBe("Saisissez au moins une mesure.");
    expect(engagementFormErrors({ ...form, likes: "beaucoup" }).likes).toBe(
      "Nombre entier attendu.",
    );
    expect(engagementFormErrors({ ...form, likes: "320" })).toEqual({});
    expect(
      engagementFromForm(
        { ...form, likes: "320", views: "4 100" },
        { id: "e1", wordingId: "w1", timeZone: "Europe/Paris" },
      ),
    ).toEqual({
      id: "e1",
      wordingId: "w1",
      recordedAt: "2026-12-01T11:00:00.000Z",
      likes: 320,
      views: 4100,
      origin: "manual",
    });
  });

  it("dernier relevé par post, posts réels publiés seulement, médiane", () => {
    const real = wording();
    const demo = wording({ isDemo: true });
    const validated = wording({ status: "validated" });
    const older = { ...stats(real.id, 100), recordedAt: "2026-11-01T10:00:00.000Z" };
    const measured = measuredPosts(
      [real, demo, validated],
      [older, stats(real.id, 300), stats(demo.id, 900), stats(validated.id, 50)],
      "likes",
    );
    expect(measured).toEqual([{ wording: real, value: 300 }]);
    expect(median([1, 3, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([])).toBe(0);
  });
});
