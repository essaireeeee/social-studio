"use client";

import { SquarePen } from "lucide-react";
import { SwipeActions } from "@/components/ui/swipe-actions";
import { useReopenInStudio } from "@/hooks/useReopenInStudio";
import { getCategory } from "@/lib/categories/registry";
import { formatDateTime } from "@/lib/format";
import { finalTextOf } from "@/lib/history/history";
import type { Generation } from "@/types/domain";
import { GenerationStatusBadge, PlannedNote } from "./GenerationStatusBadge";

interface HistoryListProps {
  generations: readonly Generation[];
  planned: ReadonlyMap<string, string>;
  onOpen: (id: string) => void;
}

/** Historique sur téléphone : cellules ; glisser vers la droite (ou appui long) pour rouvrir. */
export function HistoryList({ generations, planned, onOpen }: HistoryListProps) {
  const reopenInStudio = useReopenInStudio();
  return (
    <ul
      aria-label="Générations"
      className="overflow-hidden rounded-lg border border-separator bg-surface md:hidden"
    >
      {generations.map((g) => (
        <li key={g.id} className="border-b border-separator last:border-b-0">
          <SwipeActions
            label={`Actions : ${getCategory(g.brief.categoryId)?.label ?? "génération"}`}
            leading={[{ label: "Rouvrir", icon: SquarePen, onSelect: () => reopenInStudio(g) }]}
          >
            <button
              type="button"
              onClick={() => onOpen(g.id)}
              className="flex w-full cursor-pointer flex-col gap-1 bg-surface px-4 py-3 text-left active:bg-fill"
            >
              <span className="flex items-center justify-between gap-2 text-footnote text-muted-foreground">
                <span className="truncate">
                  {formatDateTime(g.createdAt)} · {g.brief.mode === "live" ? "LIVE" : "DAILY"} ·{" "}
                  {getCategory(g.brief.categoryId)?.label}
                </span>
                <GenerationStatusBadge status={g.status} />
              </span>
              <span className="line-clamp-2 text-subheadline">
                {finalTextOf(g).replace(/\s+/g, " ")}
              </span>
              <PlannedNote label={planned.get(g.id)} className="text-footnote" />
            </button>
          </SwipeActions>
        </li>
      ))}
    </ul>
  );
}
