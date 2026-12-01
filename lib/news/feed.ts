/**
 * Échanges avec `/api/news/fetch` (section 9.4), partagés par le client et la route.
 * La route renvoie titre, lien, date et un court extrait servant seulement à la
 * correspondance : le client ne stocke que le titre et le lien.
 */
import { z } from "zod";

export const NEWS_TIMEOUT_MS = 8_000;
export const NEWS_MAX_BYTES = 2 * 1024 * 1024;
export const NEWS_MAX_ITEMS = 50;
export const NEWS_MAX_SOURCES = 10;

export const NewsFetchRequestSchema = z.object({
  sources: z
    .array(z.object({ id: z.string().min(1), url: z.string().min(1).max(2048) }))
    .min(1)
    .max(NEWS_MAX_SOURCES),
});
export type NewsFetchRequest = z.infer<typeof NewsFetchRequestSchema>;

export interface FeedEntry {
  title: string;
  link: string;
  publishedAt?: string;
  /** Extrait (500 caractères au plus) pour la correspondance, jamais stocké. */
  snippet?: string;
}

export type FeedResult =
  | { id: string; ok: true; title?: string; items: FeedEntry[] }
  | { id: string; ok: false; error: string };

export interface NewsFetchResponse {
  results: FeedResult[];
}
