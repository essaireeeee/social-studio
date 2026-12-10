import { createColumnHelper, type RowData } from "@tanstack/react-table";
import type { DataTableFeatures } from "./features";
import { SelectCheckbox } from "./SelectCheckbox";

/**
 * Colonne de cases à cocher : « Tout sélectionner » dans l'en-tête (toutes les lignes
 * filtrées, pas seulement celles affichées), une case nommée par ligne.
 */
export function selectionColumn<TData extends RowData>(rowLabel: (row: TData) => string) {
  const helper = createColumnHelper<DataTableFeatures, TData>();
  return helper.display({
    id: "select",
    enableSorting: false,
    header: ({ table }) => (
      <SelectCheckbox
        label="Tout sélectionner"
        checked={table.getIsAllRowsSelected()}
        indeterminate={table.getIsSomeRowsSelected()}
        onChange={table.getToggleAllRowsSelectedHandler()}
      />
    ),
    cell: ({ row }) => (
      <SelectCheckbox
        label={`Sélectionner : ${rowLabel(row.original)}`}
        checked={row.getIsSelected()}
        onChange={row.getToggleSelectedHandler()}
      />
    ),
  });
}
