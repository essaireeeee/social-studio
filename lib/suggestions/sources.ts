/**
 * Sources d'une suggestion (règle 1.4) : toujours dire d'où vient l'information, avec un lien
 * vers la fiche, le post, la campagne, le jour du calendrier ou l'article.
 */
import { longDay } from "@/lib/calendar/labels";
import type { DayKey } from "@/lib/calendar/time";
import type { Fighter, Generation, HexEvent } from "@/types/domain";
import type { Campaign, NewsItem, SuggestionSource } from "@/types/v2";
import { eventLabel, fighterName, publicationLabel } from "./context";
import type { Publication } from "./types";

export const eventSource = (e: HexEvent): SuggestionSource => ({
  type: "event",
  id: e.id,
  label: eventLabel(e),
});

export const fighterSource = (f: Fighter): SuggestionSource => ({
  type: "fighter",
  id: f.id,
  label: fighterName(f),
});

export const publicationSource = (p: Publication): SuggestionSource => ({
  type: p.source,
  id: p.id,
  label: publicationLabel(p),
  ...(p.url ? { url: p.url } : {}),
});

export const generationSource = (g: Generation, label: string): SuggestionSource => ({
  type: "history",
  id: g.id,
  label,
});

export const campaignSource = (c: Campaign): SuggestionSource => ({
  type: "campaign",
  id: c.id,
  label: c.name,
});

export const calendarSource = (day: DayKey, today: DayKey): SuggestionSource => ({
  type: "calendar",
  id: day,
  label: `Calendrier du ${longDay(day, today)}`,
});

export const newsSource = (item: NewsItem): SuggestionSource => ({
  type: "news",
  id: item.id,
  label: item.title,
  url: item.url,
});

/** Lien d'une source : externe pour un article, sinon l'écran de l'application. */
export function sourceHref(source: SuggestionSource): string {
  switch (source.type) {
    case "news":
      return source.url ?? "#";
    case "event":
      return `/events?id=${encodeURIComponent(source.id)}`;
    case "fighter":
      return `/fighters?id=${encodeURIComponent(source.id)}`;
    case "campaign":
      return `/campaigns/view?id=${encodeURIComponent(source.id)}`;
    case "calendar":
      return `/calendar?day=${encodeURIComponent(source.id)}`;
    case "wording":
      return `/library?id=${encodeURIComponent(source.id)}`;
    case "history":
      return `/history?id=${encodeURIComponent(source.id)}`;
  }
}

export const isExternal = (source: SuggestionSource) => source.type === "news";
