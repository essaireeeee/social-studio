/**
 * Étapes types des plans de campagne (section 8.4). Titres et objectifs : uniquement les
 * noms des combattants, aucun fait, aucune date, aucun horaire.
 */
import type { StepBlueprint } from "./blueprint-types";

const step = (b: StepBlueprint) => b;

export const ANNOUNCE = step({
  key: "announce",
  phase: "announce",
  anchor: { kind: "announce", offset: 0 },
  nominal: -42,
  title: ({ A, B }) => `Annonce officielle : ${A} contre ${B}`,
  objective: () => "Annoncer le combat et poser l'enjeu.",
  format: "post",
  mode: "daily",
  categoryId: "daily_fight_announce",
});
export const INTRO_A = step({
  key: "intro_a",
  phase: "build_up",
  anchor: { kind: "announce", offset: 2 },
  nominal: -40,
  title: ({ A }) => `Présentation de ${A}`,
  objective: ({ A }) => `Faire découvrir le parcours de ${A}.`,
  format: "carousel",
  mode: "daily",
  categoryId: "daily_fighter_intro",
  fighter: "A",
  optional: true,
});
export const INTRO_B = step({
  key: "intro_b",
  phase: "build_up",
  anchor: { kind: "announce", offset: 4 },
  nominal: -38,
  title: ({ B }) => `Présentation de ${B}`,
  objective: ({ B }) => `Faire découvrir le parcours de ${B}.`,
  format: "carousel",
  mode: "daily",
  categoryId: "daily_fighter_intro",
  fighter: "B",
  optional: true,
});
export const STAKES = step({
  key: "stakes",
  phase: "build_up",
  anchor: { kind: "midpoint" },
  nominal: -21,
  title: () => "L'enjeu : ce que change ce combat",
  objective: () => "Développer l'angle de la campagne.",
  format: "reel",
  mode: "daily",
  categoryId: "daily_main_event",
});
export const MEDIA = step({
  key: "media",
  phase: "media",
  anchor: { kind: "milestone", milestone: "media_day" },
  nominal: -10,
  title: () => "Relais média",
  objective: () => "Relayer la présence des combattants dans les médias.",
  format: "post",
  mode: "daily",
  categoryId: "media_press",
  dependsOn: "media_day",
  optional: true,
});
export const TICKETING = step({
  key: "ticketing",
  phase: "build_up",
  anchor: { kind: "event", offset: -14 },
  nominal: -14,
  title: () => "Rappel billetterie",
  objective: () => "Rappeler la billetterie en s'appuyant sur ce combat.",
  format: "post",
  mode: "daily",
  categoryId: "daily_ticketing",
  optional: true,
});
export const FIGHT_WEEK = step({
  key: "fight_week",
  phase: "fight_week",
  anchor: { kind: "event", offset: -7 },
  nominal: -7,
  title: () => "Lancement de la Fight Week",
  objective: () => "Ouvrir la semaine du combat.",
  format: "post",
  mode: "daily",
  categoryId: "daily_fight_week",
});
export const FACEOFF = step({
  key: "faceoff",
  phase: "fight_week",
  anchor: { kind: "milestone", milestone: "press_conference" },
  nominal: -2,
  title: ({ A, B }) => `Conférence et face-à-face : ${A} et ${B}`,
  objective: () => "Montrer la confrontation avant le combat.",
  format: "reel",
  mode: "daily",
  categoryId: "daily_faceoff",
  dependsOn: "press_conference",
  optional: true,
});
export const WEIGH_IN = step({
  key: "weigh_in",
  phase: "fight_week",
  anchor: { kind: "milestone", milestone: "weigh_in" },
  nominal: -1,
  title: () => "Pesée",
  objective: () => "Relayer la pesée officielle.",
  format: "post",
  mode: "daily",
  categoryId: "daily_faceoff",
  dependsOn: "weigh_in",
});
export const LAST_SEATS = step({
  key: "last_seats",
  phase: "fight_week",
  anchor: { kind: "event", offset: -1 },
  nominal: -1,
  title: () => "Dernier rappel",
  objective: () => "Dernier rappel avant la soirée, dernières places si c'est le cas.",
  format: "story",
  mode: "daily",
  categoryId: "daily_last_seats",
  optional: true,
});
export const WALKOUT = step({
  key: "walkout",
  phase: "fight_night",
  anchor: { kind: "event", offset: 0 },
  nominal: 0,
  title: () => "Entrée des combattants",
  objective: () => "Préparer la story de l'entrée dans la cage.",
  format: "story",
  mode: "live",
  categoryId: "live_walkout",
  fighter: "A",
  optional: true,
});
export const RESULT_A = step({
  key: "result_a",
  phase: "fight_night",
  anchor: { kind: "event", offset: 0 },
  nominal: 0,
  title: ({ A }) => `Résultat : victoire de ${A}`,
  objective: () => "Brouillon prêt si le combat tourne dans ce sens.",
  format: "post",
  mode: "live",
  categoryId: "live_result",
  fighter: "A",
  dependsOn: "fight_result",
});
export const RESULT_B = step({
  key: "result_b",
  phase: "fight_night",
  anchor: { kind: "event", offset: 0 },
  nominal: 0,
  title: ({ B }) => `Résultat : victoire de ${B}`,
  objective: () => "Brouillon prêt si le combat tourne dans ce sens.",
  format: "post",
  mode: "live",
  categoryId: "live_result",
  fighter: "B",
  dependsOn: "fight_result",
});
export const REACTION = step({
  key: "reaction",
  phase: "aftermath",
  anchor: { kind: "event", offset: 1 },
  nominal: 1,
  title: () => "Réaction du vainqueur",
  objective: () => "Donner la parole au vainqueur.",
  format: "post",
  mode: "live",
  categoryId: "live_reaction",
  dependsOn: "fight_result",
});
export const MOMENT = step({
  key: "moment",
  phase: "aftermath",
  anchor: { kind: "event", offset: 2 },
  nominal: 2,
  title: () => "Moment fort du combat",
  objective: () => "Revenir sur le moment fort, en récap.",
  format: "reel",
  mode: "live",
  categoryId: "live_moment",
  dependsOn: "fight_result",
  optional: true,
});

// Intensité forte : compte à rebours, focus parcours en deux parties, story de questions.
export const COUNTDOWN = (days: number) =>
  step({
    key: `countdown_${days}`,
    phase: days > 7 ? "build_up" : "fight_week",
    anchor: { kind: "event", offset: -days },
    nominal: -days,
    title: () => `Compte à rebours : J-${days}`,
    objective: () => "Faire monter l'attente.",
    format: "story",
    mode: "daily",
    categoryId: "daily_countdown",
    intenseOnly: true,
  });
export const FOCUS_1 = step({
  key: "focus_1",
  phase: "build_up",
  anchor: { kind: "announce", offset: 7 },
  nominal: -35,
  title: ({ A, B }) => `Focus parcours (1/2) : ${A} et ${B}`,
  objective: () => "Raconter le chemin des deux combattants jusqu'à ce combat.",
  format: "carousel",
  mode: "daily",
  categoryId: "daily_retro",
  intenseOnly: true,
});
export const FOCUS_2 = step({
  key: "focus_2",
  phase: "build_up",
  anchor: { kind: "announce", offset: 10 },
  nominal: -30,
  title: ({ A, B }) => `Focus parcours (2/2) : ${A} et ${B}`,
  objective: () => "Poursuivre le récit, sans répéter la première partie.",
  format: "carousel",
  mode: "daily",
  categoryId: "daily_retro",
  intenseOnly: true,
});
export const QUESTIONS = step({
  key: "questions",
  phase: "build_up",
  anchor: { kind: "event", offset: -5 },
  nominal: -5,
  title: () => "Story de questions",
  objective: () => "Inviter la communauté à poser ses questions aux combattants.",
  format: "story",
  mode: "daily",
  categoryId: "daily_main_event",
  intenseOnly: true,
});

// Combat classique ou préliminaire : gabarit réduit.
export const SHARED_INTRO = step({
  ...INTRO_A,
  key: "intro_both",
  title: ({ A, B }) => `Présentation : ${A} et ${B}`,
  objective: () => "Présenter les deux combattants dans un même post.",
  categoryId: "daily_faceoff",
  fighter: undefined,
  optional: false,
});
