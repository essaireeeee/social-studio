"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useHistoryData } from "@/hooks/useHistoryData";
import { useNow } from "@/hooks/useNow";
import { usePlannedDates } from "@/hooks/usePlannedDates";
import {
  GENERATION_STATUSES,
  GENERATION_STATUS_LABELS,
  filterHistory,
  type HistoryFilters,
} from "@/lib/history/history";
import { MODE_LABELS } from "@/lib/shell/mode";
import type { GenerationStatus } from "@/lib/history/history";
import type { Mode } from "@/types/domain";
import { HistoryDetail } from "./HistoryDetail";
import { HistoryList } from "./HistoryList";
import { HistoryTable } from "./HistoryTable";
import { LargeTitle } from "@/components/layout/ScreenTitle";

const PAGE = 50;
const selectClass =
  "h-11 rounded-md border border-input bg-surface px-3 text-field text-foreground lg:h-9";

/** Historique des générations (section 16.1). */
export function HistoryPage() {
  const data = useHistoryData();
  const planned = usePlannedDates();
  const now = useNow(60_000);
  const [filters, setFilters] = useState<HistoryFilters>({});
  const [page, setPage] = useState(0);
  const requested = useSearchParams().get("id");
  const [openId, setOpenId] = useState<string | null>(requested);
  const rows = useMemo(() => filterHistory(data?.generations ?? [], filters), [data, filters]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  const opened = data?.generations.find((g) => g.id === openId);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 pt-3 pb-10 sm:px-6">
      <header className="flex flex-col gap-1">
        <LargeTitle>Historique</LargeTitle>
        <p className="max-w-2xl text-subheadline text-muted-foreground">
          Toutes les générations, avec leurs versions. Brouillon, en cours de modification, validé,
          publié : chaque statut a sa propre étiquette.
        </p>
      </header>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Statut
          <select
            className={selectClass}
            value={filters.status ?? ""}
            onChange={(e) => {
              setFilters((f) => ({
                ...f,
                status: (e.target.value || undefined) as GenerationStatus | undefined,
              }));
              setPage(0);
            }}
          >
            <option value="">Tous</option>
            {GENERATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {GENERATION_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Mode
          <select
            className={selectClass}
            value={filters.mode ?? ""}
            onChange={(e) => {
              setFilters((f) => ({
                ...f,
                mode: (e.target.value || undefined) as Mode | undefined,
              }));
              setPage(0);
            }}
          >
            <option value="">Tous</option>
            <option value="live">{MODE_LABELS.live}</option>
            <option value="daily">{MODE_LABELS.daily}</option>
          </select>
        </label>
        <p className="pb-1.5 text-13 text-muted-foreground" aria-live="polite">
          {rows.length} génération{rows.length > 1 ? "s" : ""}
        </p>
      </div>

      {!data ? (
        <div
          className="flex flex-col gap-2"
          aria-busy="true"
          aria-label="Chargement de l'historique"
        >
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-lg bg-fill" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-10 text-center text-13 text-muted-foreground">
          {data.generations.length === 0
            ? "Aucune génération pour l'instant. Elles apparaîtront ici dès le premier clic sur Générer."
            : "Aucune génération ne correspond aux filtres."}
        </p>
      ) : (
        <>
          <HistoryList
            generations={rows.slice(current * PAGE, (current + 1) * PAGE)}
            planned={planned}
            onOpen={setOpenId}
          />
          <HistoryTable
            generations={rows}
            filterKey={`${filters.status ?? ""}|${filters.mode ?? ""}`}
            page={current}
            pageSize={PAGE}
            planned={planned}
            onOpen={setOpenId}
          />
        </>
      )}
      {pages > 1 ? (
        <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
          Page {current + 1} sur {pages}
          <Button
            size="sm"
            variant="secondary"
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
          >
            Précédente
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={current >= pages - 1}
            onClick={() => setPage(current + 1)}
          >
            Suivante
          </Button>
        </div>
      ) : null}

      <Sheet open={Boolean(opened)} onOpenChange={(open) => !open && setOpenId(null)}>
        {opened && data ? (
          <SheetContent className="max-w-3xl">
            <HistoryDetail
              generation={opened}
              wordings={data.wordings}
              groups={data.groups}
              signatures={data.signatures}
              today={now ? now.toISOString().slice(0, 10) : ""}
            />
          </SheetContent>
        ) : null}
      </Sheet>
    </div>
  );
}
