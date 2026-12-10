"use client";

import type { Header, ReactTable, Row, RowData } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { DataTableFeatures } from "./features";

type AnyTable<TData extends RowData> = ReactTable<DataTableFeatures, TData, unknown>;

interface DataTableProps<TData extends RowData> {
  table: AnyTable<TData>;
  label: string;
  /** Lignes à monter : la tranche visible (table virtualisée) ou la page courante. */
  rows: readonly Row<DataTableFeatures, TData>[];
  /** Position de `rows[0]` dans toutes les lignes triées (pour `aria-rowindex`). */
  firstIndex?: number;
  /** Hauteur des lignes non montées, avant et après la tranche (px). */
  padTop?: number;
  padBottom?: number;
  /** Largeur (`w-*`) et alignement par identifiant de colonne. */
  columnClass?: Record<string, string>;
  rowClassName?: string;
  /** Classe de la table (largeur minimale d'une table qui défile horizontalement). */
  className?: string;
}

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

function HeadCell<TData extends RowData>({
  table,
  header,
  className,
}: {
  table: AnyTable<TData>;
  header: Header<DataTableFeatures, TData, unknown>;
  className?: string;
}) {
  const column = header.column;
  if (!column.getCanSort()) {
    return (
      <TableHead className={className}>
        {header.isPlaceholder ? null : <table.FlexRender header={header} />}
      </TableHead>
    );
  }
  const sorted = column.getIsSorted();
  const Icon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ChevronsUpDown;
  return (
    <TableHead aria-sort={sorted ? ARIA_SORT[sorted] : "none"} className={className}>
      <button
        type="button"
        onClick={column.getToggleSortingHandler()}
        className="-mx-1 inline-flex cursor-pointer items-center gap-1 rounded-sm px-1 py-0.5 hover:bg-fill hover:text-foreground focus-visible:outline-2 focus-visible:outline-label-2"
      >
        <table.FlexRender header={header} />
        <Icon aria-hidden="true" className={cn("size-3.5", !sorted && "opacity-50")} />
      </button>
    </TableHead>
  );
}

/**
 * Table triable à sélection (refonte R5, modèle `data-table` de dashboard-01 découpé) :
 * en-têtes cliquables avec `aria-sort`, lignes cochables, `aria-rowcount` / `aria-rowindex`
 * pour qu'un lecteur d'écran connaisse la taille réelle d'une table virtualisée.
 */
export function DataTable<TData extends RowData>({
  table,
  label,
  rows,
  firstIndex = 0,
  padTop = 0,
  padBottom = 0,
  columnClass = {},
  rowClassName,
  className,
}: DataTableProps<TData>) {
  const columns = table.getAllLeafColumns();
  const total = table.getRowModel().rows.length;
  const spacer = (height: number) =>
    height > 0 ? (
      <tr aria-hidden="true" style={{ height }}>
        <td colSpan={columns.length} />
      </tr>
    ) : null;

  return (
    <Table aria-label={label} aria-rowcount={total + 1} className={className}>
      <colgroup>
        {columns.map((column) => (
          <col key={column.id} className={columnClass[column.id]} />
        ))}
      </colgroup>
      <TableHeader>
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id} aria-rowindex={1} className="hover:bg-transparent">
            {group.headers.map((header) => (
              <HeadCell
                key={header.id}
                table={table}
                header={header}
                className={columnClass[header.column.id]}
              />
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {spacer(padTop)}
        {rows.map((row, i) => (
          <TableRow
            key={row.id}
            aria-rowindex={firstIndex + i + 2}
            aria-selected={row.getIsSelected()}
            data-state={row.getIsSelected() ? "selected" : undefined}
            className={rowClassName}
          >
            {row.getAllCells().map((cell) => (
              <TableCell key={cell.id} className={columnClass[cell.column.id]}>
                <table.FlexRender cell={cell} />
              </TableCell>
            ))}
          </TableRow>
        ))}
        {spacer(padBottom)}
      </TableBody>
    </Table>
  );
}
