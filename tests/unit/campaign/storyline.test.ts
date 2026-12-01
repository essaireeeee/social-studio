import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { applyAiPlan, withinFacts } from "@/lib/campaign/ai";
import { buildCampaign } from "@/lib/campaign/campaign";
import { buildGenerateSystem, buildGenerateUser } from "@/lib/ai/prompts";
import { loadGenerationContext } from "@/lib/generation/context-loader";
import { generateBody } from "@/lib/generation/orchestrator";
import { generateNativeForBrief } from "@/lib/generation/service";
import type { DexieRepository } from "@/lib/database/dexie-repository";
import { runSeed } from "@/lib/database/seed";
import { LocalBm25Retriever } from "@/lib/retrieval/retriever";
import { normalizeText } from "@/lib/editorial/text-utils";
import type { Brief } from "@/types/domain";
import type { Campaign, CampaignStep } from "@/types/v2";
import { createTestRepository, disposeRepository, fixedNow } from "../../fixtures/entities";
import { event, fighter, id, PREFS, TODAY, TZ } from "./fixtures";

let repository: DexieRepository;
let retriever: LocalBm25Retriever;
let campaign: Campaign;

const A = fighter("Jean", "Dupont", { club: "Team Fictive" });
const B = fighter("Paul", "Martin");
const ANGLE = "Une ceinture, deux trajectoires : Jean Dupont et Paul Martin se disputent le titre.";
const TAGLINE = "Une seule ceinture.";

beforeEach(async () => {
  repository = createTestRepository();
  await runSeed(repository, fixedNow());
  const ev = event();
  await repository.fighters.bulkPut([A, B]);
  await repository.events.put(ev);
  retriever = new LocalBm25Retriever();
  retriever.load(await repository.wordings.list());
  campaign = buildCampaign(
    { type: "fight", id: "x", fighters: [A, B], event: ev, cardPosition: "main", titleFight: true },
    {
      angle: ANGLE,
      angleType: "title_quest",
      keyFacts: [],
      tagline: TAGLINE,
      keywords: ["ceinture"],
      avoid: [],
      validated: true,
    },
    "standard",
    { id: id(), now: fixedNow(), today: TODAY, timeZone: TZ, prefs: PREFS, busy: [], makeId: id },
  );
  await repository.campaigns.put(campaign);
});
afterEach(async () => {
  await disposeRepository(repository);
});

const briefOf = (step: CampaignStep): Brief => ({
  mode: step.mode,
  categoryId: step.categoryId,
  platform: step.briefDraft.platform ?? "instagram",
  fields: step.briefDraft.fields ?? {},
  hashtagIds: [],
  campaign: step.briefDraft.campaign,
});
const step = (title: string) => campaign.steps.find((s) => s.title.startsWith(title))!;
const has = (text: string, part: string) => normalizeText(text).includes(normalizeText(part));

describe("storyline injecté dans chaque génération (section 8.5)", () => {
  it("trois générations successives : accroches différentes, angle et tagline présents", async () => {
    const hooks: string[] = [];
    for (const title of ["Annonce officielle", "Présentation de Jean Dupont", "L'enjeu"]) {
      const { generation } = await generateNativeForBrief(
        repository,
        retriever,
        briefOf(step(title)),
        { now: fixedNow() },
      );
      const text = generation.variants[0]!.revisions[0]!.text;
      expect(has(text, ANGLE), text).toBe(true);
      expect(has(text, TAGLINE), text).toBe(true);
      hooks.push(...generation.variants.map((v) => v.revisions[0]!.text.split("\n")[0]!));
    }
    expect(new Set(hooks.map(normalizeText)).size).toBe(hooks.length);
  });

  it("la même étape régénérée : une accroche nouvelle à chaque fois", async () => {
    const seen = new Set<string>();
    for (let i = 0; i < 3; i += 1) {
      const { generation } = await generateNativeForBrief(
        repository,
        retriever,
        briefOf(step("Annonce officielle")),
        { now: fixedNow(), regenerationCount: i },
      );
      const hook = normalizeText(generation.variants[0]!.revisions[0]!.text.split("\n")[0]!);
      expect(seen.has(hook)).toBe(false);
      seen.add(hook);
    }
  });

  it("moteur IA : bloc <campagne> (angle, tagline, mots-clés, textes déjà validés)", async () => {
    const loaded = await loadGenerationContext(repository, retriever, briefOf(step("L'enjeu")), {
      now: fixedNow(),
    });
    const body = generateBody(loaded, "anthropic");
    expect(body.campaign).toMatchObject({
      angle: ANGLE,
      tagline: TAGLINE,
      keywords: ["ceinture"],
      stepTitle: "L'enjeu : ce que change ce combat",
    });
    expect(body.facts).toEqual(expect.arrayContaining([ANGLE, TAGLINE]));
    const user = buildGenerateUser(body);
    expect(user).toContain("<campagne>");
    expect(user).toContain(`<tagline>${TAGLINE}</tagline>`);
    expect(buildGenerateSystem(body)).toContain("Ne répète ni l'accroche ni l'angle exact");
  });

  it("storyline non validé : rien n'est injecté", async () => {
    await repository.campaigns.put({
      ...campaign,
      storyline: { ...campaign.storyline, validated: false },
    });
    const loaded = await loadGenerationContext(repository, retriever, briefOf(step("L'enjeu")), {
      now: fixedNow(),
    });
    expect(loaded.campaign).toBeUndefined();
  });
});

describe("enrichissement IA (section 8.7)", () => {
  it("reformulations acceptées, dates, horaires et chiffres inventés écartés, ajouts marqués", () => {
    const facts = ["Palmarès de Jean Dupont : 8-1-0 (au 01/10/2026)"];
    const announce = step("Annonce officielle");
    const { steps, rejected } = applyAiPlan(
      campaign,
      {
        steps: [
          { id: announce.id, objective: "Installer la rivalité dès l'annonce." },
          { id: step("Pesée").id, objective: "Pesée le 22 janvier à 18 h." },
          { id: step("L'enjeu").id, angle: "Ses 12 victoires d'affilée." },
        ],
        additions: [
          {
            afterStepId: announce.id,
            title: "Coulisses de l'annonce",
            objective: "Montrer la réaction des deux camps.",
            angle: "",
            categoryId: "daily_faceoff",
            reason: "Prolonge l'annonce.",
          },
          {
            afterStepId: announce.id,
            title: "Conférence surprise",
            objective: "Le 3 janvier.",
            angle: "",
            categoryId: "daily_faceoff",
            reason: "?",
          },
          {
            afterStepId: "inconnue",
            title: "X",
            objective: "Y",
            angle: "",
            categoryId: "daily_faceoff",
            reason: "Z",
          },
        ],
      },
      facts,
      id,
    );
    expect(steps.find((s) => s.id === announce.id)!.objective).toBe(
      "Installer la rivalité dès l'annonce.",
    );
    expect(steps.find((s) => s.title === "Pesée")!.objective).toBe("Relayer la pesée officielle.");
    const added = steps.filter((s) => s.proposedBy === "ai");
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({
      title: "Coulisses de l'annonce",
      status: "proposed",
      relativeDay: announce.relativeDay,
      reason: "Prolonge l'annonce.",
    });
    expect(rejected).toBe(4);
    expect(withinFacts("Ses 8 victoires.", facts.join(" "))).toBe(true);
    expect(withinFacts("Rendez-vous à 21h.", facts.join(" "))).toBe(false);
  });
});
