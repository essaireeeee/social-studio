"use client";

import { useTable, type RowSelectionState, type SortingState } from "@tanstack/react-table";
import { useState } from "react";
import { DataTable } from "@/components/data-table/DataTable";
import { dataTableFeatures, isShiftClick } from "@/components/data-table/features";
import type { Generation } from "@/types/domain";
import { HISTORY_COLUMNS, HISTORY_COLUMN_CLASS, HistoryCellContext } from "./history-columns";
import { HistoryBulkBar } from "./HistoryBulkBar";

const rowId = (g: Generation) => g.id;
const NEWEST_FIRST: SortingState = [{ id: "date", desc: true }];

interface HistoryTableProps {
  /** Générations filtrées (statut, mode). */
  generations: Generation[];
  /** Change avec les filtres : la sélection repart de zéro. */
  filterKey: string;
  /** Page affichée (50 lignes), après tri. */
  page: number;
  pageSize: number;
  planned: ReadonlyMap<string, string>;
  onOpen: (id: string) => void;
}

/**
 * Historique sur ordinateur (refonte R5) : tri par colonne (le plus récent d'abord par défaut),
 * cases à cocher sur toutes les pages, action groupée « Ajouter comme référence ».
 */
export function HistoryTable(props: HistoryTableProps) {
  const { generations, filterKey, page, pageSize, planned, onOpen } = props;
  const [sorting, setSorting] = useState<SortingState>(NEWEST_FIRST);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [selectionKey, setSelectionKey] = useState(filterKey);
  if (selectionKey !== filterKey) {
    setSelectionKey(filterKey);
    setRowSelection({});
  }

  const table = useTable({
    features: dataTableFeatures,
    columns: HISTORY_COLUMNS,
    data: generations,
    getRowId: rowId,
    state: { sorting, rowSelection },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    enableSortingRemoval: false,
    isRowRangeSelectionEvent: isShiftClick,
  });
  const rows = table.getRowModel().rows;
  const selection = table.getSelectedRowModel().rows.map((row) => row.original);

  return (
    <HistoryCellContext value={{ planned, open: onOpen }}>
      <div className="hidden overflow-x-auto rounded-lg border border-separator bg-surface md:block">
        <DataTable
          table={table}
          label="Historique des générations"
          rows={rows.slice(page * pageSize, (page + 1) * pageSize)}
          firstIndex={page * pageSize}
          columnClass={HISTORY_COLUMN_CLASS}
          className="min-w-[60rem]"
          rowClassName="h-12"
        />
      </div>
      {selection.length > 0 ? (
        <HistoryBulkBar selection={selection} onClear={() => setRowSelection({})} />
      ) : null}
    </HistoryCellContext>
  );
}
