import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { DexieRepository } from "@/lib/database/dexie-repository";
import { runSeed } from "@/lib/database/seed";
import { deleteWordings, setReferences } from "@/lib/library/actions";
import { exportable, planReferences, referenceMessage } from "@/lib/library/selection";
import {
  createTestRepository,
  disposeRepository,
  fixedNow,
  sampleWording,
} from "../../fixtures/entities";

const later = new Date("2026-12-10T09:00:00.000Z");

describe("actions groupées : plan avant écriture", () => {
  it("ajout aux références : les exemples fictifs sont écartés, les autres datés", async () => {
    const real = { ...(await sampleWording()), isReference: false };
    const already = {
      ...(await sampleWording({ text: "Deuxième texte réel." })),
      isReference: true,
    };
    const demo = {
      ...(await sampleWording({ text: "Exemple." })),
      isDemo: true,
      isReference: false,
    };
    const plan = planReferences([real, already, demo], true, later);
    expect(plan.changed.map((w) => w.id)).toEqual([real.id]);
    expect(plan.changed[0]).toMatchObject({ isReference: true, updatedAt: later.toISOString() });
    expect(plan).toMatchObject({ unchanged: 1, demos: 1 });
    expect(referenceMessage(plan, true)).toBe(
      "1 publication ajoutée aux références (1 exemple fictif ignoré)",
    );
  });

  it("retrait des références : un exemple fictif déjà hors références ne change pas", async () => {
    const a = { ...(await sampleWording()), isReference: true };
    const b = { ...(await sampleWording({ text: "Autre." })), isReference: true };
    const demo = {
      ...(await sampleWording({ text: "Exemple." })),
      isDemo: true,
      isReference: false,
    };
    const plan = planReferences([a, b, demo], false, later);
    expect(plan.changed).toHaveLength(2);
    expect(plan).toMatchObject({ unchanged: 1, demos: 0 });
    expect(referenceMessage(plan, false)).toBe("2 publications retirées des références");
    expect(referenceMessage(planReferences([], false, later), false)).toBe(
      "Aucune publication à modifier",
    );
  });

  it("export : les exemples fictifs restent hors du fichier", async () => {
    const real = await sampleWording();
    const demo = { ...(await sampleWording({ text: "Exemple." })), isDemo: true };
    expect(exportable([real, demo])).toEqual([real]);
  });
});

describe("actions groupées : écritures", () => {
  let repository: DexieRepository;
  beforeEach(async () => {
    repository = createTestRepository();
    await runSeed(repository, fixedNow());
  });
  afterEach(async () => {
    await disposeRepository(repository);
  });

  it("références posées en une écriture, puis suppression de la sélection", async () => {
    const a = await repository.wordings.put({ ...(await sampleWording()), isReference: false });
    const b = await repository.wordings.put({
      ...(await sampleWording({ text: "Un second texte réel pour la sélection." })),
      isReference: false,
    });
    const demo = (await repository.wordings.list()).find((w) => w.isDemo)!;

    const plan = await setReferences(repository, [a, b, demo], true, later);
    expect(plan).toMatchObject({ demos: 1, unchanged: 0 });
    expect((await repository.wordings.get(a.id))?.isReference).toBe(true);
    expect((await repository.wordings.get(b.id))?.isReference).toBe(true);
    expect((await repository.wordings.get(demo.id))?.isReference).toBe(false);

    await deleteWordings(repository, [a.id, b.id]);
    expect(await repository.wordings.get(a.id)).toBeUndefined();
    expect(await repository.wordings.get(b.id)).toBeUndefined();
    expect(await repository.wordings.get(demo.id)).toBeDefined();
  });
});
