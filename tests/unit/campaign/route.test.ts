import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/campaign/plan/route";

const call = (body: unknown) =>
  POST(
    new Request("http://localhost/api/campaign/plan", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  );

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("/api/campaign/plan", () => {
  it("sans clé : statut « désactivé », le plan natif reste", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const response = await call({
      provider: "anthropic",
      facts: [],
      storyline: { angle: "Une ceinture, deux trajectoires." },
      steps: [
        {
          id: "s1",
          phase: "announce",
          title: "Annonce",
          objective: "Annoncer.",
          angle: "",
          categoryId: "daily_fight_announce",
        },
      ],
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "disabled" });
  });

  it("requête invalide : 400", async () => {
    expect((await call({ provider: "anthropic", steps: [] })).status).toBe(400);
  });
});
