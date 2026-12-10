"use client";

import { useTable, type RowSelectionState, type SortingState } from "@tanstack/react-table";
import { useState } from "react";
import { DataTable } from "@/components/data-table/DataTable";
import { dataTableFeatures, isShiftClick } from "@/components/data-table/features";
import type { LibraryData } from "@/hooks/useLibraryData";
import { useWindowVirtual } from "@/hooks/useWindowVirtual";
import type { LibrarySort } from "@/lib/library/query";
import type { Wording } from "@/types/domain";
import { LIBRARY_COLUMNS, LIBRARY_COLUMN_CLASS, LibraryActionContext } from "./library-columns";
import { LibraryBulkBar } from "./LibraryBulkBar";
import type { WordingAction } from "./WordingMenu";

/** Hauteur fixe d'une ligne (classe `h-12`) : la table est virtualisée comme la liste. */
const ROW_HEIGHT = 48;
const rowId = (w: Wording) => w.id;

interface LibraryTableProps {
  /** Résultats de `queryLibrary`, dans l'ordre du tri choisi (« Trier par »). */
  wordings: Wording[];
  /** Change avec la recherche et les filtres : la sélection repart de zéro. */
  queryKey: string;
  /** Le tri de base change : le tri par colonne est retiré pour le laisser s'appliquer. */
  baseSort: LibrarySort;
  data: LibraryData;
  onAction: (action: WordingAction, wording: Wording) => void;
}

/**
 * Bibliothèque sur ordinateur (refonte R5) : table triable par colonne, cases à cocher et
 * actions groupées. Sans tri de colonne, l'ordre est celui de « Trier par ».
 */
export function LibraryTable({ wordings, queryKey, baseSort, data, onAction }: LibraryTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [inputs, setInputs] = useState({ queryKey, baseSort });
  if (inputs.queryKey !== queryKey || inputs.baseSort !== baseSort) {
    setInputs({ queryKey, baseSort });
    if (inputs.queryKey !== queryKey) setRowSelection({});
    if (inputs.baseSort !== baseSort) setSorting([]);
  }

  const table = useTable({
    features: dataTableFeatures,
    columns: LIBRARY_COLUMNS,
    data: wordings,
    getRowId: rowId,
    state: { sorting, rowSelection },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    isRowRangeSelectionEvent: isShiftClick,
  });
  const rows = table.getRowModel().rows;
  const { ref, start, end } = useWindowVirtual({ itemCount: rows.length, rowHeight: ROW_HEIGHT });
  const selection = table.getSelectedRowModel().rows.map((row) => row.original);

  return (
    <LibraryActionContext value={onAction}>
      <div ref={ref} className="rounded-lg border border-separator bg-surface">
        <DataTable
          table={table}
          label="Publications de la bibliothèque"
          rows={rows.slice(start, end)}
          firstIndex={start}
          padTop={start * ROW_HEIGHT}
          padBottom={(rows.length - end) * ROW_HEIGHT}
          columnClass={LIBRARY_COLUMN_CLASS}
          rowClassName="h-12"
        />
      </div>
      {selection.length > 0 ? (
        <LibraryBulkBar selection={selection} data={data} onClear={() => setRowSelection({})} />
      ) : null}
    </LibraryActionContext>
  );
}
