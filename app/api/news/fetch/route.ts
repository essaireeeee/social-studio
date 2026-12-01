import { readJsonBody, reply } from "@/lib/ai/http";
import { NewsFetchRequestSchema, type FeedResult, type NewsFetchResponse } from "@/lib/news/feed";
import { fetchFeed } from "@/lib/news/fetch.server";
import { NewsFetchError } from "@/lib/news/ssrf.server";

/**
 * Flux d'actualité configurés par le CM (section 9.4). URL publiques seulement (protection
 * SSRF), 8 s et 2 Mo au plus par flux. Renvoie titres, liens et dates ; rien n'est stocké ici.
 */
export async function POST(request: Request): Promise<Response> {
  const parsed = NewsFetchRequestSchema.safeParse(await readJsonBody(request));
  if (!parsed.success)
    return reply({ error: "invalid_request", message: "Liste de flux invalide." }, 400);
  const results = await Promise.all(
    parsed.data.sources.map(async ({ id, url }): Promise<FeedResult> => {
      try {
        const feed = await fetchFeed(url, request.signal);
        return { id, ok: true, ...(feed.title ? { title: feed.title } : {}), items: feed.items };
      } catch (error) {
        return {
          id,
          ok: false,
          error: error instanceof NewsFetchError ? error.message : "Flux injoignable.",
        };
      }
    }),
  );
  const body: NewsFetchResponse = { results };
  return reply(body);
}
