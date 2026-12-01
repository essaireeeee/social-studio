/**
 * Actualisation des flux (section 9.4), côté client : à l'ouverture de l'écran Idées (au plus
 * une fois par heure et par flux) et sur « Actualiser ». Seuls les articles qui citent un
 * combattant ou un événement de la base sont gardés : titre, lien, source, date, et les
 * fiches trouvées. Aucun contenu d'article n'est stocké.
 */
import type { DataRepository } from "@/lib/database/repository";
import type { NewsItem, NewsSource } from "@/types/v2";
import type { FeedResult, NewsFetchResponse } from "./feed";
import { matchNews } from "./match";

export const NEWS_REFRESH_MS = 60 * 60 * 1000;
/** Articles oubliés après 30 jours. */
export const NEWS_KEEP_DAYS = 30;

export type NewsFetcher = (sources: { id: string; url: string }[]) => Promise<FeedResult[]>;

export const fetchNews: NewsFetcher = async (sources) => {
  const response = await fetch("/api/news/fetch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sources }),
  });
  if (!response.ok) throw new Error(`Actualisation impossible (${response.status}).`);
  return ((await response.json()) as NewsFetchResponse).results;
};

export const isDue = (source: NewsSource, now: Date) =>
  !source.lastFetchedAt || now.getTime() - Date.parse(source.lastFetchedAt) >= NEWS_REFRESH_MS;

export interface NewsRefreshReport {
  fetched: number;
  matched: number;
  errors: { source: string; message: string }[];
}

export async function refreshNews(
  repository: DataRepository,
  options: { now: Date; force?: boolean; only?: string[]; fetcher?: NewsFetcher },
): Promise<NewsRefreshReport> {
  const { now } = options;
  const sources = (await repository.newsSources.list()).filter(
    (s) =>
      s.enabled &&
      (!options.only || options.only.includes(s.id)) &&
      (options.force || isDue(s, now)),
  );
  const report: NewsRefreshReport = { fetched: 0, matched: 0, errors: [] };
  if (!sources.length) return report;
  const results = await (options.fetcher ?? fetchNews)(
    sources.map((s) => ({ id: s.id, url: s.url })),
  );
  const [fighters, events, existing] = await Promise.all([
    repository.fighters.list(),
    repository.events.list(),
    repository.newsItems.list(),
  ]);
  const byUrl = new Map(existing.map((i) => [i.url, i]));
  const nowIso = now.toISOString();
  const items: NewsItem[] = [];
  for (const result of results) {
    const source = sources.find((s) => s.id === result.id);
    if (!source) continue;
    await repository.newsSources.put({
      ...source,
      lastFetchedAt: nowIso,
      updatedAt: nowIso,
      ...(result.ok ? { lastError: undefined } : { lastError: result.error }),
    });
    if (!result.ok) {
      report.errors.push({ source: source.name, message: result.error });
      continue;
    }
    report.fetched += result.items.length;
    for (const entry of result.items) {
      const match = matchNews(`${entry.title} ${entry.snippet ?? ""}`, fighters, events);
      if (!match.fighterIds.length && !match.eventIds.length) continue;
      const previous = byUrl.get(entry.link);
      items.push({
        id: previous?.id ?? crypto.randomUUID(),
        sourceId: source.id,
        title: entry.title,
        url: entry.link,
        ...(entry.publishedAt ? { publishedAt: entry.publishedAt } : {}),
        fetchedAt: previous?.fetchedAt ?? nowIso,
        matchedFighterIds: match.fighterIds,
        matchedEventIds: match.eventIds,
      });
    }
  }
  report.matched = items.length;
  if (items.length) await repository.newsItems.bulkPut(items);
  const limit = now.getTime() - NEWS_KEEP_DAYS * 86_400_000;
  for (const old of existing) {
    if (Date.parse(old.publishedAt ?? old.fetchedAt) < limit)
      await repository.newsItems.delete(old.id);
  }
  return report;
}

/** Nouvelle source, ou erreurs du formulaire. */
export function newsSourceErrors(input: {
  name: string;
  url: string;
}): Partial<Record<"name" | "url", string>> {
  const errors: Partial<Record<"name" | "url", string>> = {};
  if (!input.name.trim()) errors.name = "Nom requis.";
  try {
    const url = new URL(input.url.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:")
      errors.url = "Adresse http ou https attendue.";
  } catch {
    errors.url = "Adresse invalide.";
  }
  return errors;
}
