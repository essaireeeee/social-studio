"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { createContext, use } from "react";
import type { DataTableFeatures } from "@/components/data-table/features";
import { selectionColumn } from "@/components/data-table/selection-column";
import { getCategory } from "@/lib/categories/registry";
import { formatDateTime } from "@/lib/format";
import { ENGINE_LABELS, GENERATION_STATUSES, finalTextOf } from "@/lib/history/history";
import { PLATFORM_RULES } from "@/lib/platforms/rules";
import type { Generation } from "@/types/domain";
import { GenerationStatusBadge, PlannedNote } from "./GenerationStatusBadge";

interface HistoryCellContext {
  /** « Planifié le … » par identifiant de génération (calendrier). */
  planned: ReadonlyMap<string, string>;
  open: (id: string) => void;
}

export const HistoryCellContext = createContext<HistoryCellContext>({
  planned: new Map(),
  open: () => undefined,
});

function StatusCell({ generation }: { generation: Generation }) {
  const { planned } = use(HistoryCellContext);
  return (
    <span className="flex flex-col items-start gap-1 py-1.5">
      <GenerationStatusBadge status={generation.status} />
      <PlannedNote label={planned.get(generation.id)} className="text-xs whitespace-normal" />
    </span>
  );
}

/** Seul bouton de la ligne : ouvre le détail (le test de l'Historique en dépend). */
function TextCell({ generation }: { generation: Generation }) {
  const { open } = use(HistoryCellContext);
  return (
    <button
      type="button"
      onClick={() => open(generation.id)}
      className="block w-full cursor-pointer truncate text-left hover:underline"
    >
      {finalTextOf(generation).replace(/\s+/g, " ")}
    </button>
  );
}

const categoryOf = (g: Generation) => getCategory(g.brief.categoryId)?.label ?? "Sans catégorie";
const helper = createColumnHelper<DataTableFeatures, Generation>();

/** Colonnes de l'Historique sur ordinateur. Définies une fois (référence stable). */
export const HISTORY_COLUMNS = helper.columns([
  selectionColumn<Generation>((g) => `${formatDateTime(g.createdAt)}, ${categoryOf(g)}`),
  helper.accessor("createdAt", {
    id: "date",
    header: "Date",
    sortFn: "basic",
    sortDescFirst: true,
    cell: ({ row }) => formatDateTime(row.original.createdAt),
  }),
  helper.accessor((g) => (g.brief.mode === "live" ? "LIVE" : "DAILY"), {
    id: "mode",
    header: "Mode",
    sortFn: "french",
  }),
  helper.accessor(categoryOf, { id: "category", header: "Catégorie", sortFn: "french" }),
  helper.accessor((g) => PLATFORM_RULES[g.brief.platform].label, {
    id: "platform",
    header: "Plateforme",
    sortFn: "french",
  }),
  helper.accessor((g) => ENGINE_LABELS[g.engine], {
    id: "engine",
    header: "Moteur",
    sortFn: "french",
  }),
  // Ordre du cycle de vie (brouillon → publié), pas l'ordre alphabétique des libellés.
  helper.accessor((g) => GENERATION_STATUSES.indexOf(g.status), {
    id: "status",
    header: "Statut",
    sortFn: "basic",
    // Valeur numérique : sans cette option, le premier clic trierait du publié au brouillon.
    sortDescFirst: false,
    cell: ({ row }) => <StatusCell generation={row.original} />,
  }),
  helper.display({
    id: "text",
    header: "Texte final",
    cell: ({ row }) => <TextCell generation={row.original} />,
  }),
]);

export const HISTORY_COLUMN_CLASS: Record<string, string> = {
  select: "w-10",
  date: "w-36",
  mode: "w-20",
  category: "w-44",
  platform: "w-28",
  engine: "w-24",
  status: "w-56",
};
