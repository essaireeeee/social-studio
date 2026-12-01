import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addAcceptedToCalendar, isAddable, planCsv, updateStep } from "@/lib/campaign/actions";
import {
  buildCampaign,
  campaignName,
  progress,
  replan,
  sourceFromFight,
  sourceFromGeneration,
} from "@/lib/campaign/campaign";
import { toUtcIso } from "@/lib/calendar/time";
import type { DexieRepository } from "@/lib/database/dexie-repository";
import type { Generation } from "@/types/domain";
import { CampaignSchema } from "@/types/v2";
import { createTestRepository, disposeRepository } from "../../fixtures/entities";
import { event, fighter, id, PREFS, TODAY, TZ } from "./fixtures";

let repository: DexieRepository;
beforeEach(() => {
  repository = createTestRepository();
});
afterEach(async () => {
  await disposeRepository(repository);
});

const A = fighter("Jean", "Dupont");
const B = fighter("Paul", "Martin");
const NOW = new Date(`${TODAY}T09:00:00.000Z`);
const storyline = {
  angle: "Une ceinture, deux trajectoires.",
  angleType: "title_quest" as const,
  keyFacts: [],
  keywords: ["ceinture"],
  avoid: [],
  validated: true,
};
const context = { today: TODAY, timeZone: TZ, prefs: PREFS, busy: [], makeId: id };

describe("campagne", () => {
  it("depuis une génération d'annonce, puis la fight card", () => {
    const ev = event({
      fightCard: [{ fighterAId: A.id, fighterBId: B.id, position: "main", title: true }],
    });
    const generation = {
      id: id(),
      createdAt: "2026-11-28T10:00:00.000Z",
      brief: {
        mode: "daily",
        categoryId: "daily_fight_announce",
        platform: "instagram",
        fields: { fighterA: "Jean Dupont", fighterB: "Paul Martin", event: ev.id },
        hashtagIds: [],
      },
    } as unknown as Generation;
    const source = sourceFromGeneration(generation, [A, B], [ev])!;
    expect(source).toMatchObject({
      type: "generation",
      cardPosition: "main",
      titleFight: true,
      announceDay: "2026-11-28",
    });
    expect(campaignName(source)).toBe("Dupont vs Martin : HEXAGONE MMA 14");
    expect(sourceFromFight(ev, 0, [A, B])).toMatchObject({ type: "fight", id: `${ev.id}:0` });
    const campaign = buildCampaign(source, storyline, "standard", {
      ...context,
      id: id(),
      now: NOW,
    });
    expect(CampaignSchema.parse(campaign).steps.length).toBe(15);
    // Annonce du 28 novembre : les étapes déjà passées sont à rattraper.
    expect(campaign.steps.some((s) => s.note?.startsWith("À rattraper"))).toBe(true);
  });

  it("changer d'intensité garde les étapes déjà au calendrier", () => {
    const source = {
      type: "fight" as const,
      id: "x",
      fighters: [A, B] as [typeof A, typeof B],
      event: event(),
      cardPosition: "main" as const,
      titleFight: false,
    };
    let campaign = buildCampaign(source, storyline, "standard", { ...context, id: id(), now: NOW });
    const first = campaign.steps[0]!;
    campaign = updateStep(campaign, first.id, { status: "scheduled", calendarItemId: id() }, NOW);
    const light = replan({ ...campaign, intensity: "light" }, source, context);
    expect(light.length).toBe(7);
    expect(light[0]).toMatchObject({ id: first.id, status: "scheduled" });
  });

  it("« Tout ajouter au calendrier » : idées datées avec rappels, « À confirmer » sans date", async () => {
    const ev = event({ milestones: [{ type: "weigh_in", date: "2027-01-22", confirmed: false }] });
    const source = {
      type: "fight" as const,
      id: "x",
      fighters: [A, B] as [typeof A, typeof B],
      event: ev,
      cardPosition: "main" as const,
      titleFight: false,
    };
    let campaign = buildCampaign(source, storyline, "standard", { ...context, id: id(), now: NOW });
    for (const s of campaign.steps.filter((x) =>
      ["Annonce officielle : Jean Dupont contre Paul Martin", "Pesée"].includes(x.title),
    )) {
      campaign = updateStep(campaign, s.id, { status: "accepted" }, NOW);
    }
    const result = await addAcceptedToCalendar(repository, campaign, ev, {
      timeZone: TZ,
      now: NOW,
      reminders: [-60],
    });
    expect(result).toMatchObject({ created: 2, undated: 1 });
    expect(result.campaign.status).toBe("active");
    const items = await repository.calendarItems.list();
    const announce = items.find((i) => i.title.startsWith("Annonce"))!;
    expect(announce).toMatchObject({
      type: "campaign_step",
      status: "idea",
      campaignId: campaign.id,
      scheduledAt: toUtcIso(TODAY, "18:30", TZ),
    });
    expect(items.find((i) => i.title === "Pesée")).toMatchObject({
      status: "to_confirm",
      scheduledAt: undefined,
    });
    expect((await repository.reminders.list()).length).toBe(1);
    const stored = (await repository.campaigns.get(campaign.id))!;
    expect(stored.steps.filter((s) => s.status === "scheduled")).toHaveLength(2);
    expect(progress(stored, new Set([announce.id]))).toEqual({ published: 1, total: 15 });
    // Une seconde fois : rien n'est dupliqué.
    expect(
      (
        await addAcceptedToCalendar(repository, stored, ev, {
          timeZone: TZ,
          now: NOW,
          reminders: [-60],
        })
      ).created,
    ).toBe(0);
  });

  it("« Tout ajouter » en un geste : plan natif proposé compris, étapes retirées et propositions de l'IA exclues", async () => {
    const ev = event({ milestones: [{ type: "weigh_in", date: "2027-01-22", confirmed: true }] });
    const source = {
      type: "fight" as const,
      id: "x",
      fighters: [A, B] as [typeof A, typeof B],
      event: ev,
      cardPosition: "main" as const,
      titleFight: false,
    };
    let campaign = buildCampaign(source, storyline, "standard", { ...context, id: id(), now: NOW });
    const [first, second] = campaign.steps;
    campaign = updateStep(campaign, first!.id, { status: "removed" }, NOW);
    campaign = {
      ...campaign,
      steps: campaign.steps.map((s) =>
        s.id === second!.id ? { ...s, proposedBy: "ai" as const } : s,
      ),
    };
    const expected = campaign.steps.filter((s) => isAddable(s, true)).length;
    expect(expected).toBe(campaign.steps.length - 2);
    const result = await addAcceptedToCalendar(repository, campaign, ev, {
      timeZone: TZ,
      now: NOW,
      reminders: [],
      includeProposed: true,
    });
    expect(result.created).toBe(expected);
    const stored = (await repository.campaigns.get(campaign.id))!;
    expect(stored.steps.find((s) => s.id === first!.id)!.status).toBe("removed");
    expect(stored.steps.find((s) => s.id === second!.id)!.status).toBe("proposed");
    expect(stored.steps.filter((s) => s.status === "scheduled")).toHaveLength(expected);
  });

  it("export CSV du plan", () => {
    const source = {
      type: "fight" as const,
      id: "x",
      fighters: [A, B] as [typeof A, typeof B],
      event: event({ date: undefined }),
      cardPosition: "card" as const,
      titleFight: false,
    };
    const csv = planCsv(
      buildCampaign(source, storyline, "standard", { ...context, id: id(), now: NOW }),
      source.event,
      TZ,
    );
    expect(csv.startsWith(`${String.fromCodePoint(0xfeff)}Ordre;Phase;Étape;Date;Repère`)).toBe(
      true,
    );
    expect(csv).toContain("Annonce officielle : Jean Dupont contre Paul Martin;;J-42");
  });
});
