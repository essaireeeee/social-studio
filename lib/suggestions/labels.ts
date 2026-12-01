/** Libellés de l'écran Idées. */
import type { SuggestionKind, SuggestionPriority } from "@/types/v2";
import type { SnoozeChoice } from "./actions";
import type { DismissReason, Segment } from "./engine";

export const KIND_LABELS: Record<SuggestionKind, string> = {
  upcoming_event: "Événement à venir",
  fighter_spotlight: "Combattant à présenter",
  campaign_next: "Étape de campagne",
  calendar_gap: "Jour sans post",
  ticketing_push: "Billetterie",
  media_relay: "Relais média",
  anniversary: "Anniversaire",
  result_followup: "Après l'événement",
  unpublished_ready: "Wordings en attente",
  format_balance: "Équilibre des formats",
  top_performer: "Ce qui marche",
  news_mention: "Actualité",
};

export const PRIORITY_LABELS: Record<SuggestionPriority, string> = {
  high: "Priorité haute",
  medium: "Priorité moyenne",
  low: "Priorité basse",
};

export const SEGMENT_LABELS: Record<Segment, string> = {
  today: "Aujourd'hui",
  week: "Cette semaine",
  later: "Plus tard",
};

export const SNOOZE_LABELS: Record<SnoozeChoice, string> = {
  tomorrow: "Demain",
  three_days: "Dans 3 jours",
  next_week: "La semaine prochaine",
};

export const DISMISS_LABELS: Record<DismissReason, string> = {
  not_relevant: "Pas pertinent",
  done: "Déjà fait",
  bad_timing: "Mauvais moment",
};
