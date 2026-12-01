/**
 * Lecture d'un flux RSS ou Atom (section 9.4) : URL publique vérifiée à chaque redirection
 * (3 au plus), 8 s au total, 2 Mo au plus, puis analyse par `rss-parser`. Code serveur.
 */
import Parser from "rss-parser";
import { NEWS_MAX_BYTES, NEWS_MAX_ITEMS, NEWS_TIMEOUT_MS, type FeedEntry } from "./feed";
import { assertPublicUrl, defaultLookup, NewsFetchError, type Lookup } from "./ssrf.server";

const MAX_REDIRECTS = 3;

export interface FeedDeps {
  fetch: typeof fetch;
  lookup: Lookup;
}

const defaultDeps: FeedDeps = { fetch: (...args) => fetch(...args), lookup: defaultLookup };

async function readLimited(response: Response): Promise<string> {
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > NEWS_MAX_BYTES)
    throw new NewsFetchError("Flux trop volumineux (2 Mo au plus).");
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > NEWS_MAX_BYTES) {
      await reader.cancel();
      throw new NewsFetchError("Flux trop volumineux (2 Mo au plus).");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8").decode(bytes);
}

/** Télécharge le flux en suivant les redirections, chacune revérifiée. */
async function download(raw: string, signal: AbortSignal, deps: FeedDeps): Promise<string> {
  let url = await assertPublicUrl(raw, deps.lookup);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const response = await deps.fetch(url, {
      redirect: "manual",
      signal,
      headers: { Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" },
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new NewsFetchError(`Redirection sans adresse (${response.status}).`);
      url = await assertPublicUrl(new URL(location, url).toString(), deps.lookup);
      continue;
    }
    if (!response.ok) throw new NewsFetchError(`Réponse HTTP ${response.status}.`);
    return readLimited(response);
  }
  throw new NewsFetchError("Trop de redirections.");
}

const httpLink = (value?: string) => {
  try {
    const url = new URL(value ?? "");
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
};

export async function fetchFeed(
  raw: string,
  outer?: AbortSignal,
  deps: FeedDeps = defaultDeps,
): Promise<{ title?: string; items: FeedEntry[] }> {
  const timeout = AbortSignal.timeout(NEWS_TIMEOUT_MS);
  const signal = outer ? AbortSignal.any([outer, timeout]) : timeout;
  let xml: string;
  try {
    xml = await download(raw, signal, deps);
  } catch (error) {
    if (error instanceof NewsFetchError) throw error;
    if (timeout.aborted) throw new NewsFetchError("Délai dépassé (8 s).");
    throw new NewsFetchError("Flux injoignable.");
  }
  let feed: Awaited<ReturnType<Parser["parseString"]>>;
  try {
    feed = await new Parser().parseString(xml);
  } catch {
    throw new NewsFetchError("Flux illisible (RSS ou Atom attendu).");
  }
  const items: FeedEntry[] = [];
  for (const entry of feed.items ?? []) {
    const title = entry.title?.replace(/\s+/g, " ").trim().slice(0, 300);
    const link = httpLink(entry.link);
    if (!title || !link) continue;
    const date =
      entry.isoDate ?? (entry.pubDate ? new Date(entry.pubDate).toISOString() : undefined);
    items.push({
      title,
      link,
      ...(date && !Number.isNaN(Date.parse(date)) ? { publishedAt: date } : {}),
      ...(entry.contentSnippet ? { snippet: entry.contentSnippet.slice(0, 500) } : {}),
    });
    if (items.length >= NEWS_MAX_ITEMS) break;
  }
  return { title: feed.title?.trim() || undefined, items };
}
