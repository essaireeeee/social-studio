/**
 * Chiffres de l'Accueil (refonte R3). Ce sont des comptes de la base, jamais des statistiques
 * de performance : le graphique d'engagement ne lit que les relevés saisis ou importés par le
 * CM, et n'existe qu'à partir de `MIN_MEASURED_POSTS` publications mesurées.
 */
import { isPending } from "@/lib/calendar/reminders";
import { addDays, todayKey } from "@/lib/calendar/time";
import { entriesBetween, type CalendarEntry } from "@/lib/calendar/views";
import { METRICS, measuredPosts, type EngagementMetric } from "@/lib/engagement/stats";
import { MIN_MEASURED_POSTS } from "@/lib/suggestions/rules";
import type { Generation, Mode, Wording } from "@/types/domain";
import type { CalendarItem, Campaign, Engagement, Reminder } from "@/types/v2";

/** Générations qui attendent une validation du CM (brouillon ou texte modifié). */
export const pendingValidation = (generations: readonly Generation[]): number =>
  generations.filter((g) => g.status === "draft" || g.status === "editing").length;

/** Campagnes actives et brouillons. Les campagnes terminées ou archivées ne comptent pas. */
export function campaignCounts(campaigns: readonly Campaign[]): { active: number; draft: number } {
  return {
    active: campaigns.filter((c) => c.status === "active").length,
    draft: campaigns.filter((c) => c.status === "draft").length,
  };
}

export interface AgendaInput {
  items: readonly CalendarItem[];
  stored: readonly CalendarItem[];
  reminders: readonly Reminder[];
  timeZone: string;
}

export interface Agenda {
  /** Jour courant (`AAAA-MM-JJ`) dans le fuseau d'affichage. */
  today: string;
  todays: CalendarEntry[];
  /** Les sept jours qui suivent. */
  week: CalendarEntry[];
  /** Rappels affichés, pas encore vus. */
  reminders: number;
  /** Posts planifiés passés sans être marqués publiés. */
  late: number;
}

/** Agenda du jour et de la semaine, calculé dans le fuseau d'affichage du calendrier. */
export function agendaOf(data: AgendaInput, now: Date): Agenda {
  const today = todayKey(now, data.timeZone);
  return {
    today,
    todays: entriesBetween(data.items, today, today, data.timeZone),
    week: entriesBetween(data.items, addDays(today, 1), addDays(today, 7), data.timeZone),
    reminders: data.reminders.filter(isPending).length,
    late: data.stored.filter((i) => i.status === "missed").length,
  };
}

// ---------------------------------------------------------------------------
// Graphique d'engagement
// ---------------------------------------------------------------------------

export interface EngagementPoint {
  wordingId: string;
  /** Date de publication (ou d'enregistrement à défaut), ISO 8601. */
  date: string;
  mode: Mode;
  categoryId: string;
  text: string;
  value: number;
}

/** Nombre de colonnes affichées : les publications mesurées les plus récentes. */
export const CHART_POSTS = 24;

/** Mesures disponibles pour le graphique : au moins `MIN_MEASURED_POSTS` posts renseignés. */
export function chartMetrics(
  wordings: readonly Wording[],
  engagement: readonly Engagement[],
): EngagementMetric[] {
  return METRICS.filter(
    (metric) => measuredPosts(wordings, engagement, metric).length >= MIN_MEASURED_POSTS,
  );
}

/** Dernières publications mesurées pour une mesure, de la plus ancienne à la plus récente. */
export function engagementSeries(
  wordings: readonly Wording[],
  engagement: readonly Engagement[],
  metric: EngagementMetric,
  limit = CHART_POSTS,
): EngagementPoint[] {
  const points = measuredPosts(wordings, engagement, metric).map(({ wording, value }) => ({
    wordingId: wording.id,
    date: wording.date ?? wording.createdAt,
    mode: wording.mode,
    categoryId: wording.categoryId,
    text: wording.text,
    value,
  }));
  points.sort((a, b) => a.date.localeCompare(b.date) || a.wordingId.localeCompare(b.wordingId));
  return points.slice(-limit);
}
