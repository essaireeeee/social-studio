import { describe, expect, it } from "vitest";
import { buildContext } from "@/lib/suggestions/context";
import { generateCandidates } from "@/lib/suggestions/engine";
import { GENERATORS } from "@/lib/suggestions/generators";
import type { SuggestionInput } from "@/lib/suggestions/types";
import type { Campaign } from "@/types/v2";
import {
  at,
  day,
  event,
  fighter,
  generation,
  id,
  input,
  item,
  news,
  stats,
  wording,
} from "./fixtures";

const run = (kind: keyof typeof GENERATORS, data: SuggestionInput) =>
  GENERATORS[kind](buildContext(data));

describe("fighter_spotlight (critère de la section 9.6)", () => {
  const dupont = fighter("Jean", "Dupont");
  const martin = fighter("Paul", "Martin");
  const ev = event({
    date: day(12),
    fightCard: [{ fighterAId: dupont.id, fighterBId: martin.id, position: "main" }],
  });
  const lastPost = wording({ date: at(-40), fighterIds: [dupont.id] });
  const recentMartin = wording({ date: at(-3), text: "Paul Martin à l'entraînement." });

  it("événement dans 12 jours, combattant sans post depuis 40 jours : suggestion avec les deux sources", () => {
    const out = run(
      "fighter_spotlight",
      input({ fighters: [dupont, martin], events: [ev], wordings: [lastPost, recentMartin] }),
    );
    expect(out).toHaveLength(1);
    const [s] = out;
    expect(s!.title).toBe("Présenter Jean Dupont avant HEXAGONE MMA 14");
    expect(s!.why).toBe("Combat dans 12 jours. Aucun post sur Jean Dupont depuis 40 jours.");
    expect(s!.sources.map((x) => x.type)).toEqual(["fighter", "event", "wording"]);
    expect(s!.sources[0]!.id).toBe(dupont.id);
    expect(s!.sources[1]!.id).toBe(ev.id);
    expect(s!.briefDraft.fields).toEqual({ fighter: "Jean Dupont", event: "HEXAGONE MMA 14" });
  });

  it("le nom complet dans le texte compte comme un post sur le combattant", () => {
    const out = run(
      "fighter_spotlight",
      input({ fighters: [dupont, martin], events: [ev], wordings: [lastPost, recentMartin] }),
    );
    expect(out.some((s) => s.sources[0]!.id === martin.id)).toBe(false);
  });

  it("un post prévu sur le combattant d'ici l'événement suffit", () => {
    const planned = item({ scheduledAt: at(4), fighterIds: [dupont.id] });
    const out = run(
      "fighter_spotlight",
      input({
        fighters: [dupont, martin],
        events: [ev],
        wordings: [lastPost, recentMartin],
        calendarItems: [planned],
      }),
    );
    expect(out).toHaveLength(0);
  });

  it("les exemples fictifs ne comptent pas comme des posts", () => {
    const demo = wording({ date: at(-2), fighterIds: [dupont.id], isDemo: true });
    const out = run(
      "fighter_spotlight",
      input({ fighters: [dupont, martin], events: [ev], wordings: [demo, recentMartin] }),
    );
    expect(out[0]!.why).toBe("Combat dans 12 jours. Aucun post enregistré sur Jean Dupont.");
  });
});

describe("upcoming_event", () => {
  const ev = event({ date: day(18) });
  it("dernier post événement trop ancien", () => {
    const out = run(
      "upcoming_event",
      input({ events: [ev], wordings: [wording({ date: at(-9), eventId: ev.id })] }),
    );
    expect(out[0]!.why).toBe(
      "HEXAGONE MMA 14 dans 18 jours : dernier post sur l'événement il y a 9 jours.",
    );
    expect(out[0]!.categoryId).toBe("daily_countdown");
    expect(out[0]!.briefDraft.fields).toEqual({ event: "HEXAGONE MMA 14", daysLeft: "18" });
  });
  it("rythme tenu : rien", () => {
    const out = run(
      "upcoming_event",
      input({ events: [ev], wordings: [wording({ date: at(-5), eventId: ev.id })] }),
    );
    expect(out).toHaveLength(0);
  });
  it("hors des 45 jours : rien", () => {
    expect(run("upcoming_event", input({ events: [event({ date: day(60) })] }))).toHaveLength(0);
  });
});

describe("campaign_next", () => {
  const ev = event({ date: day(20) });
  const stepId = id();
  const campaign = {
    id: id(),
    name: "Dupont vs Martin : HEXAGONE MMA 14",
    status: "active",
    sourceType: "fight",
    sourceId: ev.id,
    eventId: ev.id,
    fighterIds: [],
    cardPosition: "main",
    titleFight: false,
    intensity: "standard",
    storyline: { angle: "x", angleKind: "custom", keywords: [], avoid: [], validated: true },
    steps: [
      {
        id: stepId,
        order: 0,
        phase: "build_up",
        title: "Présentation de Paul Martin",
        objective: "",
        relativeDay: -18,
        platforms: ["instagram"],
        mode: "daily",
        categoryId: "daily_fighter_intro",
        angle: "",
        briefDraft: { fields: { fighter: "Paul Martin" } },
        status: "accepted",
        proposedBy: "native",
      },
    ],
    createdAt: at(-10),
    updatedAt: at(-10),
  } as unknown as Campaign;

  it("étape due dans 2 jours, pas rédigée", () => {
    const [s] = run("campaign_next", input({ events: [ev], campaigns: [campaign] }));
    expect(s!.why).toBe("Étape « Présentation de Paul Martin » prévue jeudi, pas encore rédigée.");
    expect(s!.briefDraft.campaign).toEqual({ campaignId: campaign.id, stepId });
    expect(s!.suggestedDate).toBe(day(2));
  });
  it("étape déjà rédigée : rien", () => {
    const written = generation({
      brief: {
        mode: "daily",
        categoryId: "daily_fighter_intro",
        platform: "instagram",
        fields: {},
        hashtagIds: [],
        campaign: { campaignId: campaign.id, stepId },
      },
    });
    expect(
      run("campaign_next", input({ events: [ev], campaigns: [campaign], generations: [written] })),
    ).toHaveLength(0);
  });
});

describe("calendar_gap", () => {
  // Un post chaque mercredi des 8 dernières semaines (le 2 décembre 2026 est un mercredi).
  const wednesdays = Array.from({ length: 8 }, (_, i) =>
    wording({ date: at(1 - 7 * (i + 1)), categoryId: "daily_retro" }),
  );
  it("rien de prévu mercredi alors que le rythme en prévoit un", () => {
    const out = run("calendar_gap", input({ wordings: wednesdays }));
    expect(out).toHaveLength(1);
    expect(out[0]!.why).toBe("Rien de prévu demain. Vous publiez en général 1 post le mercredi.");
    expect(out[0]!.categoryId).toBe("daily_retro");
    expect(out[0]!.suggestedDate).toBe(day(1));
  });
  it("un post prévu mercredi : rien", () => {
    const planned = item({ scheduledAt: at(1) });
    expect(
      run("calendar_gap", input({ wordings: wednesdays, calendarItems: [planned] })),
    ).toHaveLength(0);
  });
  it("médiane sous 1 : rien", () => {
    expect(run("calendar_gap", input({ wordings: wednesdays.slice(0, 3) }))).toHaveLength(0);
  });
});

describe("ticketing_push", () => {
  const ev = event({ date: day(7) });
  it("J-7 sans post billetterie", () => {
    const [s] = run("ticketing_push", input({ events: [ev] }));
    expect(s!.dedupeKey).toBe(`ticketing_push:${ev.id}:7`);
    expect(s!.why).toBe("HEXAGONE MMA 14 à J-7 aujourd'hui : aucun post billetterie enregistré.");
  });
  it("post billetterie il y a 3 jours : rien", () => {
    const recent = wording({ date: at(-3), categoryId: "daily_ticketing", eventId: ev.id });
    expect(run("ticketing_push", input({ events: [ev], wordings: [recent] }))).toHaveLength(0);
  });
});

describe("media_relay", () => {
  const ev = event({
    date: day(10),
    milestones: [{ type: "media_day", date: day(2), confirmed: true }],
  });
  it("journée média confirmée sans relais prévu", () => {
    const [s] = run("media_relay", input({ events: [ev] }));
    expect(s!.why).toBe("Journée média de HEXAGONE MMA 14 jeudi : pas de relais prévu.");
  });
  it("jalon non confirmé : rien", () => {
    const unconfirmed = event({
      milestones: [{ type: "media_day", date: day(2), confirmed: false }],
    });
    expect(run("media_relay", input({ events: [unconfirmed] }))).toHaveLength(0);
  });
  it("relais prévu : rien ; rappel « Passage TV » du calendrier sans relais : suggestion", () => {
    const relay = item({ scheduledAt: at(2), eventId: ev.id });
    expect(run("media_relay", input({ events: [ev], calendarItems: [relay] }))).toHaveLength(0);
    const tv = item({ type: "reminder", title: "Passage TV de Jean Dupont", scheduledAt: at(3) });
    const out = run("media_relay", input({ calendarItems: [tv] }));
    expect(out[0]!.title).toBe("Relayer : Passage TV de Jean Dupont");
  });
});

describe("anniversary", () => {
  it("KO publié il y a un an, à deux jours près, avec lien vers le post", () => {
    const dupont = fighter("Jean", "Dupont");
    const ko = wording({
      date: "2025-12-03T21:30:00.000Z",
      categoryId: "live_ko",
      mode: "live",
      fighterIds: [dupont.id],
      instagramUrl: "https://www.instagram.com/p/abc/",
    });
    const [s] = run("anniversary", input({ fighters: [dupont], wordings: [ko] }));
    expect(s!.title).toBe("Il y a un an : KO / TKO, Jean Dupont");
    expect(s!.sources[0]).toMatchObject({ type: "wording", id: ko.id, url: ko.instagramUrl });
    expect(s!.suggestedDate).toBe("2026-12-03");
  });
  it("victoire de l'historique d'une fiche", () => {
    const f = fighter("Jean", "Dupont", {
      fightHistory: [
        { date: "2024-11-29", opponent: "Tom Essai", result: "W", method: "Soumission" },
      ],
    });
    const [s] = run("anniversary", input({ fighters: [f] }));
    expect(s!.title).toBe("Il y a 2 ans : victoire de Jean Dupont contre Tom Essai (Soumission)");
  });
  it("hors de la fenêtre de 3 jours : rien", () => {
    const ko = wording({ date: "2025-12-10T21:30:00.000Z", categoryId: "live_ko", mode: "live" });
    expect(run("anniversary", input({ wordings: [ko] }))).toHaveLength(0);
  });
});

describe("result_followup", () => {
  const ev = event({ number: 13, date: day(-1) });
  const live = wording({ date: at(-1), mode: "live", categoryId: "live_ko" });
  it("résultats LIVE publiés, ni récap ni remerciements", () => {
    const [s] = run("result_followup", input({ events: [ev], wordings: [live] }));
    expect(s!.why).toBe(
      "HEXAGONE MMA 13 terminé hier : 1 post LIVE publié, ni récap ni remerciements.",
    );
  });
  it("remerciements publiés : rien", () => {
    const thanks = wording({ date: at(0), categoryId: "comm_thanks", eventId: ev.id });
    expect(run("result_followup", input({ events: [ev], wordings: [live, thanks] }))).toHaveLength(
      0,
    );
  });
});

describe("unpublished_ready", () => {
  it("trois wordings validés depuis plus de 5 jours, un planifié écarté", () => {
    const gens = [generation(), generation(), generation(), generation()];
    const planned = item({ generationId: gens[3]!.id });
    const [s] = run("unpublished_ready", input({ generations: gens, calendarItems: [planned] }));
    expect(s!.title).toBe("3 wordings validés attendent une date");
    expect(s!.sources).toHaveLength(3);
    expect(s!.sources.every((x) => x.type === "history")).toBe(true);
  });
  it("validé il y a 2 jours : rien", () => {
    const recent = generation({ updatedAt: at(-2) });
    expect(run("unpublished_ready", input({ generations: [recent] }))).toHaveLength(0);
  });
});

describe("format_balance", () => {
  const recent = Array.from({ length: 6 }, (_, i) => wording({ date: at(-2 - i) }));
  it("plus aucune présentation de combattant depuis 30 jours", () => {
    const old = wording({ date: at(-50), categoryId: "daily_fighter_intro" });
    const [s] = run("format_balance", input({ wordings: [...recent, old] }));
    expect(s!.why).toMatch(
      /^Aucune présentation de combattant publiée depuis 30 jours, sur 6 posts publiés\./,
    );
    expect(s!.sources[0]!.id).toBe(old.id);
  });
  it("type jamais publié : rien (pas de manque mesurable)", () => {
    expect(run("format_balance", input({ wordings: recent }))).toHaveLength(0);
  });
});

describe("top_performer : jamais sous 8 posts mesurés", () => {
  const faceoffs = Array.from({ length: 8 }, (_, i) =>
    wording({ date: at(-20 - i), categoryId: "daily_faceoff" }),
  );
  const others = Array.from({ length: 8 }, (_, i) => wording({ date: at(-40 - i) }));
  const likes = [...faceoffs.map((w) => stats(w.id, 900)), ...others.map((w) => stats(w.id, 300))];
  it("7 posts mesurés : absent", () => {
    const out = run(
      "top_performer",
      input({ wordings: faceoffs.slice(0, 7), engagement: likes.slice(0, 7) }),
    );
    expect(out).toHaveLength(0);
  });
  it("8 posts Face-off au-dessus de la médiane : présent, avec le nombre de posts mesurés", () => {
    const [s] = run(
      "top_performer",
      input({ wordings: [...faceoffs, ...others], engagement: likes }),
    );
    expect(s!.why).toBe("Vos posts « Face-off » font 1,5× la médiane des likes (8 posts mesurés).");
  });
});

describe("news_mention", () => {
  it("article qui cite un combattant : titre et lien seulement, faits à vérifier", () => {
    const dupont = fighter("Jean", "Dupont");
    const article = news({ title: "Jean Dupont prêt", matchedFighterIds: [dupont.id] });
    const [s] = run(
      "news_mention",
      input({
        fighters: [dupont],
        newsItems: [article],
        newsSources: [
          {
            id: "source-1",
            name: "MMA Actu",
            url: "https://media.example.com/rss",
            enabled: true,
            createdAt: at(-30),
            updatedAt: at(-30),
          },
        ],
      }),
    );
    expect(s!.why).toBe(
      "MMA Actu cite Jean Dupont : relais presse possible. Faits à vérifier dans l'article avant de rédiger.",
    );
    expect(s!.sources[0]).toMatchObject({ type: "news", url: article.url, label: article.title });
    // Le titre de l'article n'entre pas dans le brief.
    expect(JSON.stringify(s!.briefDraft)).not.toContain("prêt");
  });
  it("article de plus de 7 jours : rien", () => {
    const old = news({ publishedAt: at(-9), matchedFighterIds: ["x"] });
    expect(run("news_mention", input({ newsItems: [old] }))).toHaveLength(0);
  });
});

describe("sans donnée réelle", () => {
  it("seulement les exemples fictifs et la fiche de Samba Sima : aucune suggestion", () => {
    const demos = Array.from({ length: 6 }, (_, i) =>
      wording({ isDemo: true, date: at(-7 * i - 6), categoryId: "live_ko", mode: "live" }),
    );
    const samba = fighter("Samba", "Sima");
    expect(generateCandidates(input({ wordings: demos, fighters: [samba] }))).toEqual([]);
  });
});
