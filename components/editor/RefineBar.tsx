"use client";

import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/tooltip";
import { refineAvailability } from "@/lib/generation/orchestrator";
import { cn } from "@/lib/utils";
import type { Engine, RefineAction } from "@/types/domain";

const ACTIONS: { action: RefineAction; label: string }[] = [
  { action: "shorten", label: "Raccourcir" },
  { action: "punchier", label: "Plus percutant" },
  { action: "institutional", label: "Plus institutionnel" },
  { action: "new_hook", label: "Nouvelle accroche" },
  { action: "toggle_emojis", label: "Emojis +/-" },
  { action: "rephrase", label: "Reformuler" },
  { action: "regenerate", label: "Régénérer" },
];

interface RefineBarProps {
  engine: Engine;
  busy?: RefineAction | "decline";
  disabled?: boolean;
  onRefine: (action: RefineAction, instruction?: string) => void;
}

/**
 * Retouches d'une variante (section 13.4) : chaque action ajoute une révision. Libellés seuls,
 * sans emoji (refonte R4).
 */
export function RefineBar({ engine, busy, disabled, onRefine }: RefineBarProps) {
  const [instruction, setInstruction] = useState("");
  const customBlocked = refineAvailability(engine, "custom");
  const locked = Boolean(busy) || disabled;

  const apply = () => {
    if (!instruction.trim() || customBlocked || locked) return;
    onRefine("custom", instruction.trim());
    setInstruction("");
  };

  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label="Retouches" className="flex flex-wrap gap-1">
        {ACTIONS.map(({ action, label }) => (
          <button
            key={action}
            type="button"
            disabled={locked}
            aria-busy={busy === action || undefined}
            onClick={() => onRefine(action)}
            className={cn(
              "flex h-7 cursor-pointer items-center gap-1 rounded-md border border-separator bg-surface px-2 text-xs text-foreground accent-transition hover:bg-fill active:bg-fill/70 disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:min-h-9",
              busy === action && "border-label/40",
            )}
          >
            {busy === action ? (
              <LoaderCircle className="size-3 animate-spin" aria-hidden="true" />
            ) : null}
            {label}
          </button>
        ))}
      </div>
      <Tooltip content={customBlocked ?? ""} enabled={Boolean(customBlocked)} side="top">
        <div className="flex gap-1.5">
          <Input
            aria-label="Une consigne particulière ?"
            placeholder="Une consigne particulière ?"
            disabled={Boolean(customBlocked) || locked}
            value={instruction}
            onChange={(event) => setInstruction(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !(event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                apply();
              }
            }}
          />
          <Button
            variant="secondary"
            disabled={Boolean(customBlocked) || locked || !instruction.trim()}
            loading={busy === "custom"}
            onClick={apply}
          >
            Appliquer
          </Button>
        </div>
      </Tooltip>
      {customBlocked ? <p className="text-xs text-muted-foreground">{customBlocked}.</p> : null}
    </div>
  );
}
