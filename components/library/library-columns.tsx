"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { createContext, use } from "react";
import type { DataTableFeatures } from "@/components/data-table/features";
import { selectionColumn } from "@/components/data-table/selection-column";
import { Badge } from "@/components/ui/badge";
import { getCategory } from "@/lib/categories/registry";
import { formatDate } from "@/lib/format";
import { DEMO_BADGE, DEMO_BADGE_SHORT, STATUS_LABELS } from "@/lib/library/labels";
import type { Wording } from "@/types/domain";
import { WordingMenu, type WordingAction } from "./WordingMenu";
import { excerptOf } from "./WordingRow";

/** Action demandée depuis une cellule (consulter, menu) : fournie par `LibraryTable`. */
export const LibraryActionContext = createContext<(action: WordingAction, w: Wording) => void>(
  () => undefined,
);

function ConsultCell({ wording }: { wording: Wording }) {
  const onAction = use(LibraryActionContext);
  return (
    <button
      type="button"
      onClick={() => onAction("consult", wording)}
      className="block w-full cursor-pointer truncate text-left hover:underline"
    >
      {excerptOf(wording.text)}
    </button>
  );
}

function MenuCell({ wording }: { wording: Wording }) {
  const onAction = use(LibraryActionContext);
  return <WordingMenu wording={wording} onAction={onAction} />;
}

function ReferenceCell({ wording }: { wording: Wording }) {
  if (wording.isDemo) {
    return (
      <Badge variant="warning" title={DEMO_BADGE}>
        {DEMO_BADGE_SHORT}
      </Badge>
    );
  }
  return wording.isReference ? (
    <span>Référence</span>
  ) : (
    <span className="text-muted-foreground">Hors références</span>
  );
}

const helper = createColumnHelper<DataTableFeatures, Wording>();
const rowLabel = (w: Wording) => excerptOf(w.text).slice(0, 60);

/** Colonnes de la Bibliothèque sur ordinateur. Définies une fois (référence stable). */
export const LIBRARY_COLUMNS = helper.columns([
  selectionColumn<Wording>(rowLabel),
  helper.display({
    id: "text",
    header: "Publication",
    cell: ({ row }) => <ConsultCell wording={row.original} />,
  }),
  helper.accessor((w) => getCategory(w.categoryId)?.label ?? "Sans catégorie", {
    id: "category",
    header: "Catégorie",
    sortFn: "french",
  }),
  helper.accessor((w) => w.date ?? w.createdAt, {
    id: "date",
    header: "Date",
    sortFn: "basic",
    sortDescFirst: true,
    cell: ({ row }) =>
      row.original.date ? (
        formatDate(row.original.date)
      ) : (
        <span className="text-muted-foreground" title="Pas de date de publication : date d'ajout">
          {formatDate(row.original.createdAt)}
        </span>
      ),
  }),
  helper.accessor((w) => STATUS_LABELS[w.status], {
    id: "status",
    header: "Statut",
    sortFn: "french",
    cell: ({ row }) => (
      <Badge variant={row.original.status === "published" ? "success" : "neutral"}>
        {STATUS_LABELS[row.original.status]}
      </Badge>
    ),
  }),
  helper.accessor((w) => (w.isDemo ? 0 : w.isReference ? 2 : 1), {
    id: "reference",
    header: "Référence",
    sortFn: "basic",
    sortDescFirst: true,
    cell: ({ row }) => <ReferenceCell wording={row.original} />,
  }),
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => <MenuCell wording={row.original} />,
  }),
]);

export const LIBRARY_COLUMN_CLASS: Record<string, string> = {
  select: "w-10",
  category: "w-44",
  date: "w-28",
  status: "w-24",
  reference: "w-40",
  actions: "w-14 text-right",
};
