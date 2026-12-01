import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/suggestions/ai/route";
import { applyRefinements, refineRequest } from "@/lib/suggestions/ai";
import type { Suggestion } from "@/types/v2";

const suggestion: Suggestion = {
  id: "s1",
  kind: "fighter_spotlight",
  status: "new",
  title: "Présenter Jean Dupont avant HEXAGONE MMA 14",
  why: "Combat dans 12 jours. Aucun post sur Jean Dupont depuis 40 jours.",
  sources: [{ type: "fighter", id: "f1", label: "Jean Dupont" }],
  mode: "daily",
  categoryId: "daily_fighter_intro",
  platforms: ["instagram"],
  score: 70,
  priority: "high",
  briefDraft: {},
  dedupeKey: "k1",
  createdAt: "2026-12-01T08:00:00.000Z",
};

describe("Affiner avec l'IA", () => {
  it("la requête ne transmet que l'idée et le libellé de ses sources", () => {
    expect(refineRequest([suggestion], "anthropic").suggestions[0]).toEqual({
      id: "s1",
      kind: "fighter_spotlight",
      title: suggestion.title,
      why: suggestion.why,
      sources: ["Jean Dupont"],
    });
  });

  it("garde une reformulation sans fait nouveau, écarte celle qui ajoute un chiffre ou une date", () => {
    const ok = applyRefinements([suggestion], {
      suggestions: [
        {
          id: "s1",
          title: "Jean Dupont, à J-12 de HEXAGONE MMA 14",
          angle: "Le retour d'un cadre.",
        },
      ],
    });
    expect(ok.updated[0]!.refined).toEqual({
      title: "Jean Dupont, à J-12 de HEXAGONE MMA 14",
      angle: "Le retour d'un cadre.",
    });
    const bad = applyRefinements([suggestion], {
      suggestions: [
        { id: "s1", title: "Jean Dupont, 9 victoires d'affilée", angle: "Une série." },
        { id: "s2", title: "Inconnue", angle: "x" },
      ],
    });
    expect(bad).toEqual({ updated: [], rejected: 1 });
    const dated = applyRefinements([suggestion], {
      suggestions: [{ id: "s1", title: "Jean Dupont le 12 décembre", angle: "Rendez-vous à 20h." }],
    });
    expect(dated.rejected).toBe(1);
  });

  it("route : requête invalide refusée ; moteur non configuré signalé sans erreur", async () => {
    const bad = await POST(
      new Request("http://x/api/suggestions/ai", { method: "POST", body: "{}" }),
    );
    expect(bad.status).toBe(400);
    const previous = process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    const response = await POST(
      new Request("http://x/api/suggestions/ai", {
        method: "POST",
        body: JSON.stringify(refineRequest([suggestion], "anthropic")),
      }),
    );
    if (previous !== undefined) process.env.ANTHROPIC_API_KEY = previous;
    expect(await response.json()).toMatchObject({ status: "disabled" });
  });
});
