import type { Mode } from "@/types/domain";

/** Couleur de série d'un mode (tokens `chart-*` de `globals.css`). */
export const SERIES_COLOR: Record<Mode, string> = {
  live: "var(--chart-1)",
  daily: "var(--chart-2)",
};

const count = new Intl.NumberFormat("fr-FR");

/** « 1 240 » : espace fine des milliers, sans décimale. */
export const formatCount = (value: number) => count.format(value);
