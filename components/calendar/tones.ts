import type { ItemTone } from "@/lib/calendar/items";

/** Pastille de couleur : rouge LIVE, or DAILY, gris rappel, cercle vide pour un événement. */
export const TONE_DOT: Record<ItemTone, string> = {
  live: "bg-live",
  daily: "bg-daily",
  reminder: "bg-label-3",
  event: "border-2 border-label-2 bg-transparent",
};

/** Bloc horaire : fond teinté léger, filet de couleur à gauche, texte principal. */
export const TONE_BLOCK: Record<ItemTone, string> = {
  live: "bg-live/10 border-l-[3px] border-live",
  daily: "bg-daily/10 border-l-[3px] border-daily",
  reminder: "bg-fill border-l-[3px] border-label-3",
  event: "bg-surface border border-label-3",
};
