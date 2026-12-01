import type { Fighter, Generation, HexEvent, Wording } from "@/types/domain";
import type { CalendarItem, Engagement, NewsItem } from "@/types/v2";
import type { SuggestionInput } from "@/lib/suggestions/types";

let n = 0;
export const id = () => `00000000-0000-4000-9000-${String((n += 1)).padStart(12, "0")}`;

/** Mardi 1er décembre 2026, 9 h à Paris. */
export const NOW = new Date("2026-12-01T08:00:00.000Z");
export const TZ = "Europe/Paris";

/** Jour décalé de `offset` jours par rapport au 1er décembre 2026. */
export function day(offset: number): string {
  const d = new Date(Date.UTC(2026, 11, 1 + offset));
  return d.toISOString().slice(0, 10);
}
/** Date ISO à midi (Paris) du jour décalé. */
export const at = (offset: number) => `${day(offset)}T11:00:00.000Z`;

export function fighter(first: string, last: string, patch: Partial<Fighter> = {}): Fighter {
  return {
    id: id(),
    firstName: first,
    lastName: last,
    fightHistory: [],
    updatedAt: at(-10),
    ...patch,
  };
}

export function event(patch: Partial<HexEvent> = {}): HexEvent {
  return {
    id: id(),
    name: "HEXAGONE MMA",
    number: 14,
    date: day(12),
    city: "Paris",
    links: [],
    broadcasters: [],
    confirmedSchedule: false,
    fightCard: [],
    milestones: [],
    updatedAt: at(-5),
    ...patch,
  };
}

export function wording(patch: Partial<Wording> = {}): Wording {
  return {
    id: id(),
    text: "Texte publié.",
    textNormalized: "texte publie.",
    contentHash: "0".repeat(64),
    mode: "daily",
    categoryId: "daily_sport_news",
    platform: "instagram",
    fighterIds: [],
    hashtags: [],
    emojis: [],
    tags: [],
    status: "published",
    source: "manual",
    isDemo: false,
    isReference: true,
    createdAt: at(-100),
    updatedAt: at(-100),
    ...patch,
  } as Wording;
}

export function generation(patch: Partial<Generation> = {}): Generation {
  return {
    id: id(),
    createdAt: at(-8),
    updatedAt: at(-8),
    brief: {
      mode: "daily",
      categoryId: "daily_sport_news",
      platform: "instagram",
      fields: {},
      hashtagIds: [],
    },
    engine: "native",
    referenceIds: [],
    variants: [],
    status: "validated",
    ...patch,
  } as Generation;
}

export function item(patch: Partial<CalendarItem> = {}): CalendarItem {
  return {
    id: id(),
    type: "post",
    status: "idea",
    title: "Post prévu",
    scheduledAt: at(2),
    allDay: false,
    platforms: ["instagram"],
    fighterIds: [],
    createdAt: at(-1),
    updatedAt: at(-1),
    ...patch,
  };
}

export function stats(wordingId: string, likes: number): Engagement {
  return { id: id(), wordingId, recordedAt: at(-1), likes, origin: "manual" };
}

export function news(patch: Partial<NewsItem> = {}): NewsItem {
  return {
    id: id(),
    sourceId: "source-1",
    title: "Article",
    url: "https://media.example.com/article",
    publishedAt: at(-1),
    fetchedAt: at(0),
    matchedFighterIds: [],
    matchedEventIds: [],
    ...patch,
  };
}

export function input(patch: Partial<SuggestionInput> = {}): SuggestionInput {
  return {
    now: NOW,
    timeZone: TZ,
    wordings: [],
    generations: [],
    fighters: [],
    events: [],
    calendarItems: [],
    campaigns: [],
    engagement: [],
    newsItems: [],
    newsSources: [],
    ...patch,
  };
}
