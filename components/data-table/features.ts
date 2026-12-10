import {
  constructSortFn,
  createSortedRowModel,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_basic,
  tableFeatures,
} from "@tanstack/react-table";

/**
 * Fonctions des tables de l'application (refonte R5, `@tanstack/react-table` v9) : tri par
 * colonne et sélection de lignes. Objet stable, défini une fois au niveau du module.
 * `french` compare les libellés dans l'ordre alphabétique français (accents compris).
 */
export const dataTableFeatures = tableFeatures({
  rowSortingFeature,
  rowSelectionFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    basic: sortFn_basic,
    french: constructSortFn({
      sort: (a: unknown, b: unknown) => String(a ?? "").localeCompare(String(b ?? ""), "fr"),
    }),
  },
});

export type DataTableFeatures = typeof dataTableFeatures;

/** Maj+clic sur une case : sélection de la plage depuis la dernière case cochée. */
export const isShiftClick = (event: unknown): boolean =>
  Boolean((event as { nativeEvent?: { shiftKey?: boolean } } | null)?.nativeEvent?.shiftKey);
