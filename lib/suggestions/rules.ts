/** Seuils des générateurs (section 9.2), réunis pour être lus et ajustés au même endroit. */

/** Événements pris en compte : dans les 45 prochains jours. */
export const EVENT_HORIZON_DAYS = 45;

/** Écart maximal entre deux posts sur un événement, selon le temps qui reste avant lui. */
export function eventPostGap(daysLeft: number): number {
  if (daysLeft > 30) return 10;
  if (daysLeft > 14) return 7;
  if (daysLeft > 7) return 4;
  return 2;
}

/** Combattant de la fight card sans post depuis au moins ce nombre de jours. */
export const SPOTLIGHT_MIN_GAP = 21;

/** Étape de campagne due dans ce délai et pas encore rédigée. */
export const CAMPAIGN_DUE_DAYS = 3;

/** Rythme habituel : médiane par jour de la semaine sur 8 semaines. */
export const RHYTHM_WEEKS = 8;
/** Jours examinés pour les trous du calendrier, et nombre de trous signalés au plus. */
export const GAP_LOOKAHEAD_DAYS = 7;
export const GAP_MAX_SUGGESTIONS = 3;

/** Billetterie : relance à J-21, J-7 et J-2, si aucun post billetterie depuis 5 jours. */
export const TICKETING_MARKS = [21, 7, 2] as const;
export const TICKETING_RECENT_DAYS = 5;

/** Anniversaire : à plus ou moins 3 jours de la date. */
export const ANNIVERSARY_WINDOW = 3;
export const ANNIVERSARY_MAX = 3;

/** Récap et remerciements : événement terminé depuis moins de 3 jours. */
export const FOLLOWUP_DAYS = 3;

/** Générations validées non planifiées depuis plus de 5 jours. */
export const READY_AFTER_DAYS = 5;

/** Équilibre des formats : fenêtre de 30 jours, au moins 5 publications pour en juger. */
export const BALANCE_WINDOW_DAYS = 30;
export const BALANCE_MIN_POSTS = 5;

/** Statistiques : aucun calcul sous 8 posts mesurés dans une catégorie (section 9.3). */
export const MIN_MEASURED_POSTS = 8;
/** Catégorie au-dessus de la médiane : au moins 1,3 fois la médiane de tous les posts mesurés. */
export const TOP_PERFORMER_RATIO = 1.3;

/** Articles d'actualité pris en compte : publiés depuis moins de 7 jours. */
export const NEWS_MAX_AGE_DAYS = 7;

/** Liste du jour : 8 suggestions au plus, au moins 2 types différents (section 9.5). */
export const DAILY_MAX = 8;
export const DAILY_MIN_KINDS = 2;

/** Pénalité d'une idée proche refusée dans les 14 derniers jours, selon le motif. */
export const DISMISS_WINDOW_DAYS = 14;
/** « Mauvais moment » : l'idée peut revenir après 7 jours. Les autres motifs l'écartent. */
export const BAD_TIMING_RETRY_DAYS = 7;
/** Suggestions refusées ou acceptées oubliées après 90 jours. */
export const FORGET_AFTER_DAYS = 90;
