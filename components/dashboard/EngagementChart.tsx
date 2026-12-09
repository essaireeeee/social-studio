"use client";

import { Bar, BarChart, CartesianGrid, Cell, Tooltip, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltipFrame, SeriesKey } from "@/components/ui/chart";
import { getCategory } from "@/lib/categories/registry";
import type { EngagementPoint } from "@/lib/dashboard/overview";
import { METRIC_LABELS, type EngagementMetric } from "@/lib/engagement/stats";
import { formatDate } from "@/lib/format";
import { MODE_LABELS } from "@/lib/shell/mode";
import { SERIES_COLOR, formatCount } from "./engagement-format";

const compact = new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 });
const dayMonth = (iso: string) => formatDate(iso).slice(0, 5);

function EngagementTooltip({
  active,
  payload,
  metric,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
  metric: EngagementMetric;
}) {
  const point = payload?.[0]?.payload as EngagementPoint | undefined;
  if (!active || !point) return null;
  return (
    <ChartTooltipFrame>
      <span className="text-sm font-semibold">
        {formatCount(point.value)} {METRIC_LABELS[metric].toLowerCase()}
      </span>
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <SeriesKey color={SERIES_COLOR[point.mode]} shape="line" />
        {MODE_LABELS[point.mode]} · {getCategory(point.categoryId)?.label} ·{" "}
        {formatDate(point.date)}
      </span>
      <span className="line-clamp-2 text-muted-foreground">{point.text}</span>
    </ChartTooltipFrame>
  );
}

/**
 * Graphique d'engagement (refonte R3) : une colonne par publication mesurée, dans l'ordre
 * chronologique, couleur du mode. Colonnes de 24 px au plus, coin arrondi de 4 px côté valeur,
 * grille horizontale en filet. Chargé à la demande : `recharts` n'entre dans le bundle de
 * l'Accueil que si le graphique s'affiche.
 */
export default function EngagementChart({
  points,
  metric,
}: {
  points: EngagementPoint[];
  metric: EngagementMetric;
}) {
  const max = Math.max(0, ...points.map((p) => p.value));
  const tick = (value: number) => (max >= 10_000 ? compact.format(value) : formatCount(value));
  const data = points.map((point, index) => ({ ...point, index }));

  return (
    <ChartContainer className="h-56">
      <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap="18%">
        <CartesianGrid vertical={false} stroke="var(--separator)" strokeWidth={1} />
        <XAxis
          dataKey="index"
          tickLine={false}
          axisLine={{ stroke: "var(--separator)" }}
          tickFormatter={(index: number) => (data[index] ? dayMonth(data[index].date) : "")}
          minTickGap={20}
          tickMargin={6}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={44}
          tickCount={5}
          allowDecimals={false}
          tickFormatter={tick}
        />
        <Tooltip
          cursor={{ fill: "var(--fill)" }}
          isAnimationActive={false}
          content={({ active, payload }) => (
            <EngagementTooltip active={active} payload={payload} metric={metric} />
          )}
        />
        <Bar
          dataKey="value"
          name={METRIC_LABELS[metric]}
          radius={[4, 4, 0, 0]}
          maxBarSize={24}
          isAnimationActive={false}
        >
          {data.map((point) => (
            <Cell key={point.wordingId} fill={SERIES_COLOR[point.mode]} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
