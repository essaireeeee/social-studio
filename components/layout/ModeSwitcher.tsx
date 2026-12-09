"use client";

import { useRef, type KeyboardEvent } from "react";
import { Tooltip } from "@/components/ui/tooltip";
import { MODE_LABELS } from "@/lib/shell/mode";
import { cn } from "@/lib/utils";
import type { Mode } from "@/types/domain";

interface ModeSwitcherProps {
  mode: Mode;
  onChange: (mode: Mode) => void;
  /**
   * `sidebar` : en tête de la barre latérale, empilé en deux pastilles en colonne d'icônes.
   * `screen` : haut des écrans Accueil et Studio sur téléphone et tablette.
   */
  placement: "sidebar" | "screen";
  className?: string;
}

const MODES: readonly Mode[] = ["live", "daily"];
const SHORTCUTS: Record<Mode, string> = { live: "Alt+L", daily: "Alt+D" };
const NEXT_KEYS = new Set(["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"]);

/**
 * Sélecteur de mode (refonte R2) : contrôle segmenté neutre, segment actif blanc, pastille
 * rouge (LIVE SHOW, qui pulse quand le mode est actif) ou orange (DAILY & MEDIA). La couleur
 * du mode reste dans la pastille : le contrôle lui-même ne se remplit plus.
 * Groupe radio : un seul arrêt de tabulation, les flèches changent le mode, comme des boutons
 * radio natifs. `Alt+L` / `Alt+D` partout dans l'application.
 */
export function ModeSwitcher({ mode, onChange, placement, className }: ModeSwitcherProps) {
  const refs = useRef<Partial<Record<Mode, HTMLButtonElement | null>>>({});
  const sidebar = placement === "sidebar";

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!NEXT_KEYS.has(event.key)) return;
    event.preventDefault();
    const next = mode === "live" ? "daily" : "live";
    onChange(next);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label="Mode de travail"
      className={cn(
        "grid w-full auto-cols-fr grid-flow-col rounded-md bg-fill p-0.5",
        sidebar && "lg:sidebar-collapsed:grid-flow-row lg:sidebar-collapsed:gap-0.5",
        className,
      )}
    >
      {MODES.map((value) => {
        const active = value === mode;
        return (
          <Tooltip
            key={value}
            content={`${MODE_LABELS[value]} (${SHORTCUTS[value]})`}
            side={sidebar ? "right" : "bottom"}
          >
            <button
              ref={(node) => {
                refs.current[value] = node;
              }}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={MODE_LABELS[value]}
              aria-keyshortcuts={SHORTCUTS[value]}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(value)}
              onKeyDown={onKeyDown}
              className={cn(
                "flex h-7 cursor-pointer items-center justify-center gap-1.5 rounded-sm px-2 text-xs font-medium tracking-wide whitespace-nowrap transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-[color-mix(in_srgb,var(--label)_18%,transparent)] focus-visible:outline-none pointer-coarse:h-10",
                sidebar && "lg:sidebar-collapsed:h-7 lg:sidebar-collapsed:px-0",
                active
                  ? "bg-surface text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08),0_0_0_0.5px_rgba(0,0,0,0.06)] dark:bg-surface-3"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "size-1.5 shrink-0 rounded-full",
                  value === "live" ? "bg-live" : "bg-daily",
                  active ? value === "live" && "animate-on-air" : "opacity-60",
                )}
                aria-hidden="true"
              />
              <span aria-hidden="true" className={cn(sidebar && "lg:sidebar-collapsed:hidden")}>
                {MODE_LABELS[value]}
              </span>
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
}
