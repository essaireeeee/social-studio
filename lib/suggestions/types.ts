/**
 * Types des suggestions « Idées » (section 9). Logique pure : les générateurs lisent un
 * contexte calculé une fois (`buildContext`) et renvoient des candidats, notés ensuite par
 * `scoreOf` (section 9.5).
 */
import type { DayKey } from "@/lib/calendar/time";
import type { Fighter, Generation, HexEvent, Mode, Platform, Wording } from "@/types/domain";
import type {
  BriefDraft,
  CalendarItem,
  Campaign,
  Engagement,
  NewsItem,
  NewsSource,
  SuggestionKind,
  SuggestionSource,
} from "@/types/v2";

/** Données réelles lues dans la base. Les exemples fictifs sont écartés par `buildContext`. */
export interface SuggestionInput {
  now: Date;
  timeZone: string;
  wordings: readonly Wording[];
  generations: readonly Generation[];
  fighters: readonly Fighter[];
  events: readonly HexEvent[];
  calendarItems: readonly CalendarItem[];
  campaigns: readonly Campaign[];
  engagement: readonly Engagement[];
  newsItems: readonly NewsItem[];
  newsSources: readonly NewsSource[];
}

/**
 * Publication réellement enregistrée : wording de la bibliothèque daté (import, saisie,
 * post marqué publié) ou génération déclarée publiée et absente de la bibliothèque.
 */
export interface Publication {
  id: string;
  source: "wording" | "history";
  /** Jour de publication, dans le fuseau d'affichage. */
  day: DayKey;
  iso: string;
  mode: Mode;
  categoryId: string;
  fighterIds: string[];
  eventId?: string;
  url?: string;
}

export interface SuggestionContext extends SuggestionInput {
  today: DayKey;
  /** Publications réelles, de la plus récente à la plus ancienne. */
  publications: Publication[];
  /** Éléments du calendrier à venir ou passés, hors annulés, avec leur jour. */
  planned: { item: CalendarItem; day: DayKey }[];
}

/** Composantes du score (section 9.5). */
export interface ScoreSignals {
  /** 0-40 : proximité de l'échéance. */
  urgency: number;
  /** 0-25 : jours depuis le dernier post comparable, rapportés au seuil. */
  gap: number;
  /** 0-20 : main event, titre, combattant mis en avant. */
  importance: number;
  /** 0-10 : format ou catégorie sous-représentés. */
  balance: number;
  /** 0-5 : fraîcheur de la source. */
  freshness: number;
}

/** Ce que renvoie un générateur, avant score et fusion avec les suggestions enregistrées. */
export interface Candidate {
  kind: SuggestionKind;
  dedupeKey: string;
  title: string;
  why: string;
  sources: SuggestionSource[];
  mode: Mode;
  categoryId: string;
  platforms: Platform[];
  suggestedDate?: DayKey;
  briefDraft: BriefDraft;
  signals: ScoreSignals;
}

export type Generator = (ctx: SuggestionContext) => Candidate[];
