"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { SeriesKey } from "@/components/ui/chart";
import { getCategory } from "@/lib/categories/registry";
import { chartMetrics, engagementSeries } from "@/lib/dashboard/overview";
import { METRIC_LABELS } from "@/lib/engagement/stats";
import { formatDate } from "@/lib/format";
import { MODE_LABELS } from "@/lib/shell/mode";
import type { Mode, Wording } from "@/types/domain";
import type { Engagement } from "@/types/v2";
import { DashboardBlock } from "./DashboardBlock";
import { SERIES_COLOR, formatCount } from "./engagement-format";

const EngagementChart = dynamic(() => import("./EngagementChart"), {
  ssr: false,
  loading: () => <div className="h-56 animate-skeleton rounded-lg bg-fill" />,
});

const cell = "px-2 py-1.5 text-left font-normal";

/**
 * Engagement des publications (refonte R3). N'existe qu'à partir de 8 publications réelles
 * mesurées (relevés saisis ou importés par le CM) : sans relevés, pas de bloc. Une seule
 * mesure, les J'aime de préférence ; les valeurs restent lisibles sans survol dans le tableau.
 */
export function EngagementBlock({
  wordings,
  engagement,
}: {
  wordings: Wording[];
  engagement: Engagement[];
}) {
  const metrics = useMemo(() => chartMetrics(wordings, engagement), [wordings, engagement]);
  const metric = metrics.includes("likes") ? "likes" : metrics[0];
  const points = useMemo(
    () => (metric ? engagementSeries(wordings, engagement, metric) : []),
    [wordings, engagement, metric],
  );
  if (!metric) return null;
  const modes = (["live", "daily"] as Mode[]).filter((m) => points.some((p) => p.mode === m));
  const label = METRIC_LABELS[metric];

  return (
    <DashboardBlock title="Engagement des publications" href="/library" linkLabel="Bibliothèque">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="text-xs text-muted-foreground">
          {label} des {points.length} dernières publications mesurées
          {modes.length === 1 ? ` (${MODE_LABELS[modes[0]!]})` : ""}, d&apos;après vos relevés.
        </p>
        {modes.length > 1 ? (
          <ul aria-label="Légende" className="flex gap-3 text-xs text-muted-foreground">
            {modes.map((mode) => (
              <li key={mode} className="flex items-center gap-1.5">
                <SeriesKey color={SERIES_COLOR[mode]} />
                {MODE_LABELS[mode]}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <EngagementChart points={points} metric={metric} />
      <details className="group text-13">
        <summary className="w-fit cursor-pointer text-xs text-muted-foreground hover:text-foreground">
          Données du graphique
        </summary>
        <div className="mt-2 max-h-72 overflow-auto rounded-lg border border-separator">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-surface-2 text-muted-foreground">
              <tr>
                <th className={cell}>Date</th>
                <th className={cell}>Mode</th>
                <th className={cell}>Catégorie</th>
                <th className={`${cell} text-right`}>{label}</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {[...points].reverse().map((p) => (
                <tr key={p.wordingId} className="border-t border-separator">
                  <td className={cell}>{formatDate(p.date)}</td>
                  <td className={cell}>{MODE_LABELS[p.mode]}</td>
                  <td className={cell}>{getCategory(p.categoryId)?.label}</td>
                  <td className={`${cell} text-right`}>{formatCount(p.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </DashboardBlock>
  );
}
