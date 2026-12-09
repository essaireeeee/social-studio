"use client";

import type { ComponentProps, ReactNode } from "react";
import { ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";

/**
 * Conteneur de graphique (adapté de `chart.tsx` de shadcn/ui v4, MIT) : `recharts` dans un
 * conteneur à la taille du parent, axes et grille sur nos tokens. Les séries lisent
 * `--chart-1` (LIVE SHOW) et `--chart-2` (DAILY & MEDIA) ; le texte reste en `label-2`.
 * Version réduite : pas de configuration injectée en `<style>`, les thèmes passent par les
 * tokens de `globals.css`.
 */
export function ChartContainer({
  className,
  children,
  ...props
}: ComponentProps<"div"> & { children: ReactNode }) {
  return (
    <div
      data-slot="chart"
      className={cn(
        "w-full text-xs [&_.recharts-cartesian-axis-tick_text]:fill-[var(--label-2)] [&_.recharts-layer]:outline-none [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-[var(--fill)] [&_.recharts-surface]:outline-none",
        className,
      )}
      {...props}
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 640, height: 220 }}
      >
        {children}
      </ResponsiveContainer>
    </div>
  );
}

/** Cadre d'info-bulle : surface flottante, bordure de 1 px, valeur en tête. */
export function ChartTooltipFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex max-w-64 flex-col gap-1 rounded-lg border border-separator bg-surface-float px-3 py-2 text-xs text-foreground shadow-float">
      {children}
    </div>
  );
}

/** Repère de série : trait court de la couleur de la série (info-bulle), carré (légende). */
export function SeriesKey({ color, shape = "rect" }: { color: string; shape?: "rect" | "line" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "shrink-0",
        shape === "rect" ? "size-2.5 rounded-[2px]" : "h-0.5 w-3 rounded-full",
      )}
      style={{ backgroundColor: color }}
    />
  );
}
