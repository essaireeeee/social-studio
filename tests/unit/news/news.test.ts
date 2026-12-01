import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { DexieRepository } from "@/lib/database/dexie-repository";
import { refreshNews } from "@/lib/news/actions";
import { fetchFeed, type FeedDeps } from "@/lib/news/fetch.server";
import { matchNews } from "@/lib/news/match";
import { assertPublicUrl, isPrivateAddress } from "@/lib/news/ssrf.server";
import { POST } from "@/app/api/news/fetch/route";
import { createTestRepository, disposeRepository } from "../../fixtures/entities";
import { event, fighter } from "../suggestions/fixtures";

const RSS = (items: string) => `<?xml version="1.0"?>
<rss version="2.0"><channel><title>MMA Actu</title><link>https://media.example.com</link>
${items}
</channel></rss>`;
const ITEM = (
  title: string,
  link = "https://media.example.com/a",
  date = "Mon, 30 Nov 2026 10:00:00 GMT",
) =>
  `<item><title>${title}</title><link>${link}</link><pubDate>${date}</pubDate><description>Résumé.</description></item>`;

const publicLookup = async () => ["93.184.216.34"];

function deps(routes: Record<string, () => Response>, lookup = publicLookup): FeedDeps {
  return {
    lookup,
    fetch: (async (input: string | URL | Request) => {
      const url = input.toString();
      const route = routes[url];
      if (!route) throw new Error(`inattendu : ${url}`);
      return route();
    }) as typeof fetch,
  };
}

describe("protection SSRF", () => {
  it.each([
    ["127.0.0.1", true],
    ["10.2.3.4", true],
    ["172.16.0.1", true],
    ["172.32.0.1", false],
    ["192.168.1.10", true],
    ["169.254.169.254", true],
    ["100.64.0.1", true],
    ["0.0.0.0", true],
    ["::1", true],
    ["::", true],
    ["fd12:3456::1", true],
    ["fe80::1", true],
    ["::ffff:127.0.0.1", true],
    ["::ffff:93.184.216.34", false],
    ["93.184.216.34", false],
    ["2606:4700::6810:84e5", false],
    ["pas-une-ip", true],
  ])("%s privée : %s", (ip, expected) => {
    expect(isPrivateAddress(ip)).toBe(expected);
  });

  it("refuse localhost, les noms sans domaine, les IP privées et les autres protocoles", async () => {
    for (const url of [
      "http://localhost:3000/rss",
      "http://intranet/rss",
      "http://127.0.0.1/rss",
      "http://[::1]/rss",
      "http://service.internal/rss",
      "file:///etc/passwd",
      "ftp://media.example.com/rss",
      "http://user:pass@media.example.com/rss",
    ]) {
      await expect(assertPublicUrl(url, publicLookup), url).rejects.toThrow();
    }
  });

  it("refuse un nom public qui se résout vers une IP privée", async () => {
    await expect(
      assertPublicUrl("https://piege.example.com/rss", async () => ["10.0.0.5"]),
    ).rejects.toThrow("réseau local ou privé");
  });

  it("refuse une redirection vers une adresse privée", async () => {
    const d = deps({
      "https://media.example.com/rss": () =>
        new Response(null, { status: 302, headers: { location: "http://127.0.0.1/admin" } }),
    });
    await expect(fetchFeed("https://media.example.com/rss", undefined, d)).rejects.toThrow(
      "réseau local ou privé",
    );
  });

  it("refuse un flux de plus de 2 Mo", async () => {
    const big = "x".repeat(2 * 1024 * 1024 + 10);
    const d = deps({ "https://media.example.com/rss": () => new Response(big) });
    await expect(fetchFeed("https://media.example.com/rss", undefined, d)).rejects.toThrow("2 Mo");
  });

  it("suit une redirection publique puis lit le flux", async () => {
    const d = deps({
      "https://media.example.com/rss": () =>
        new Response(null, { status: 301, headers: { location: "/flux.xml" } }),
      "https://media.example.com/flux.xml": () => new Response(RSS(ITEM("Jean Dupont prêt"))),
    });
    const feed = await fetchFeed("https://media.example.com/rss", undefined, d);
    expect(feed.title).toBe("MMA Actu");
    expect(feed.items).toEqual([
      {
        title: "Jean Dupont prêt",
        link: "https://media.example.com/a",
        publishedAt: "2026-11-30T10:00:00.000Z",
        snippet: "Résumé.",
      },
    ]);
  });

  it("route : requête invalide refusée, adresse privée signalée sans appel réseau", async () => {
    const bad = await POST(new Request("http://x/api/news/fetch", { method: "POST", body: "{}" }));
    expect(bad.status).toBe(400);
    const response = await POST(
      new Request("http://x/api/news/fetch", {
        method: "POST",
        body: JSON.stringify({ sources: [{ id: "s1", url: "http://localhost/rss" }] }),
      }),
    );
    expect(await response.json()).toEqual({
      results: [{ id: "s1", ok: false, error: "Adresse refusée : réseau local ou privé." }],
    });
  });
});

describe("correspondance RSS", () => {
  const dupont = fighter("Jean", "Dupont", { nickname: "Le Marteau" });
  const ali = fighter("Éric", "Lefèvre");
  const ev = event({ number: 14 });
  const match = (text: string) => matchNews(text, [dupont, ali], [ev]);

  it("nom complet, sans accents ni casse", () => {
    expect(match("JEAN DUPONT prêt pour son combat").fighterIds).toEqual([dupont.id]);
    expect(match("Eric Lefevre signe à Paris").fighterIds).toEqual([ali.id]);
  });
  it("prénom seul ou nom seul : aucune correspondance", () => {
    expect(match("Jean s'entraîne à Paris").fighterIds).toEqual([]);
    expect(match("Dupont s'entraîne à Paris").fighterIds).toEqual([]);
  });
  it("surnom, mot entier", () => {
    expect(match("Le Marteau est de retour").fighterIds).toEqual([dupont.id]);
    expect(match("Le Marteaux est de retour").fighterIds).toEqual([]);
  });
  it("événement avec son numéro", () => {
    expect(match("Carte complète de l'Hexagone MMA 14").eventIds).toEqual([ev.id]);
    expect(match("Hexagone MMA 140 annoncé").eventIds).toEqual([]);
  });
});

describe("actualisation des flux", () => {
  let repository: DexieRepository;
  beforeEach(() => {
    repository = createTestRepository();
  });
  afterEach(async () => {
    await disposeRepository(repository);
  });

  it("garde titre et lien des articles qui citent la base, au plus une fois par heure", async () => {
    const dupont = fighter("Jean", "Dupont");
    await repository.fighters.put(dupont);
    await repository.newsSources.put({
      id: "s1",
      name: "MMA Actu",
      url: "https://media.example.com/rss",
      enabled: true,
      createdAt: "2026-11-01T00:00:00.000Z",
      updatedAt: "2026-11-01T00:00:00.000Z",
    });
    let calls = 0;
    const fetcher = async () => {
      calls += 1;
      return [
        {
          id: "s1",
          ok: true as const,
          items: [
            { title: "Jean Dupont prêt", link: "https://media.example.com/a", snippet: "x" },
            { title: "Jean s'entraîne", link: "https://media.example.com/b" },
          ],
        },
      ];
    };
    const now = new Date("2026-12-01T08:00:00.000Z");
    const report = await refreshNews(repository, { now, fetcher });
    expect(report).toEqual({ fetched: 2, matched: 1, errors: [] });
    const items = await repository.newsItems.list();
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      title: "Jean Dupont prêt",
      url: "https://media.example.com/a",
      matchedFighterIds: [dupont.id],
    });
    expect(Object.keys(items[0]!)).not.toContain("snippet");
    // Moins d'une heure après : pas de nouvel appel, sauf « Actualiser ».
    await refreshNews(repository, { now: new Date(now.getTime() + 30 * 60_000), fetcher });
    expect(calls).toBe(1);
    await refreshNews(repository, {
      now: new Date(now.getTime() + 30 * 60_000),
      fetcher,
      force: true,
    });
    expect(calls).toBe(2);
    expect(await repository.newsItems.list()).toHaveLength(1);
  });
});
