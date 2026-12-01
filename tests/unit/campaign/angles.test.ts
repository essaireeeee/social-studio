import { describe, expect, it } from "vitest";
import { proposeAngles } from "@/lib/campaign/angles";
import { collectFacts, winStreak } from "@/lib/campaign/facts";
import { event, fighter, TODAY } from "./fixtures";

const W = (date: string, opponent = "X") => ({ date, opponent, result: "W" as const });
const L = (date: string, opponent = "X") => ({ date, opponent, result: "L" as const });

function angles(
  a = fighter("Jean", "Dupont"),
  b = fighter("Paul", "Martin"),
  titleFight = false,
  ev = event(),
) {
  const facts = collectFacts({
    fighters: [a, b],
    event: ev,
    cardPosition: "main",
    titleFight,
    today: TODAY,
  });
  return { facts, proposals: proposeAngles([a, b], facts, { titleFight, city: ev.city }) };
}

describe("faits des fiches", () => {
  it("palmarès daté, série, dernier combat, club, expérience, enjeu, événement", () => {
    const a = fighter("Jean", "Dupont", {
      club: "Team Paris",
      record: { wins: 8, losses: 1, draws: 0, asOf: "2026-10-01" },
      fightHistory: [W("2026-09-01"), W("2026-05-01"), W("2026-01-01"), L("2025-06-01")],
    });
    const { facts } = angles(a, undefined, true);
    const value = (label: string) => facts.find((f) => f.label === label)?.value;
    expect(value("Palmarès de Jean Dupont")).toBe("8-1-0 (au 01/10/2026)");
    expect(value("Série de Jean Dupont")).toBe("3 victoires de suite (historique saisi)");
    expect(winStreak(a)).toBe(3);
    expect(value("Enjeu")).toBe("combat pour un titre");
    expect(value("Événement")).toBe("HEXAGONE MMA 14");
    expect(
      facts.every((f) => f.sourceRef.startsWith("fighter:") || f.sourceRef.startsWith("event:")),
    ).toBe(true);
  });
});

describe("angles proposés (table 8.3)", () => {
  it("titre sans champion : « Une ceinture, deux trajectoires »", () => {
    const { proposals } = angles(undefined, undefined, true);
    expect(proposals[0]).toMatchObject({
      type: "title_quest",
      label: "Une ceinture, deux trajectoires",
    });
    expect(proposals[0]!.facts.map((f) => f.kind)).toEqual(["title_fight"]);
  });

  it("champion : défense ; série de 3 : ascension ; défaite récente : retour", () => {
    const a = fighter("Jean", "Dupont", { editorialNotes: "Champion des poids légers." });
    const b = fighter("Paul", "Martin", {
      fightHistory: [W("2026-09-01"), W("2026-05-01"), W("2026-01-01")],
    });
    expect(angles(a, b, true).proposals.map((p) => p.type)).toEqual(["defense", "rise"]);
    const c = fighter("Ali", "Ben", { fightHistory: [L("2026-08-01", "Tom Essai")] });
    const { proposals } = angles(c, b);
    expect(proposals.map((p) => p.type)).toEqual(["redemption", "rise"]);
    expect(proposals[0]!.angle).toBe(
      "Ali Ben retrouve la cage après sa défaite contre Tom Essai le 01/08/2026.",
    );
  });

  it("revanche, domicile, styles opposés, expérience face à la relève", () => {
    const a = fighter("Jean", "Dupont", {
      club: "Paris Fight Club",
      bio: "Lutteur de formation.",
      fightHistory: [W("2025-03-01", "Paul Martin")],
      record: { wins: 12, losses: 2, draws: 0, asOf: "2026-10-01" },
    });
    const b = fighter("Paul", "Martin", {
      bio: "Frappeur venu du kickboxing.",
      record: { wins: 3, losses: 0, draws: 0, asOf: "2026-10-01" },
    });
    const types = angles(a, b).proposals.map((p) => p.type);
    expect(types).toEqual(["veteran_vs_prospect", "rivalry", "homecoming"]);
    const contrast = proposeAngles(
      [a, b],
      collectFacts({ fighters: [a, b], cardPosition: "main", titleFight: false, today: TODAY }),
      { titleFight: false },
    );
    expect(contrast.map((p) => p.type)).toContain("contrast");
  });

  it("aucun signal : angle libre à écrire ; règle Samba Sima", () => {
    expect(angles().proposals).toEqual([
      { type: "custom", label: "Angle libre", angle: "", facts: [] },
    ]);
    const samba = fighter("Samba", "Sima", {
      fightHistory: [W("2026-09-01"), W("2026-05-01"), W("2026-01-01")],
    });
    const rise = angles(samba).proposals.find((p) => p.type === "rise")!;
    expect(rise.angle).toBe("Le crack Samba Sima arrive sur une série de 3 victoires.");
    const lost = fighter("Samba", "Sima", { fightHistory: [L("2026-09-01")] });
    const redemption = angles(lost).proposals.find((p) => p.type === "redemption")!;
    expect(redemption.angle).not.toMatch(/crack/);
  });
});
