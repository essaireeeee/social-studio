"use client";

import { ChevronDown, Radio } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/useMedia";
import { useLiveSession } from "@/hooks/useLiveSession";
import { sessionSummary } from "@/lib/shell/live-session";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui.store";

const TITLE = "Session Live";

/** Icône ronde de la barre de navigation iOS (téléphone). */
const phoneButton =
  "relative flex size-9 cursor-pointer items-center justify-center rounded-full hover:bg-fill active:opacity-60 pointer-coarse:size-11";

function LiveDot({ className }: { className?: string }) {
  return (
    <span
      className={cn("size-2 shrink-0 animate-on-air rounded-full bg-live", className)}
      aria-hidden="true"
    />
  );
}

/** Détail de la session en cours : ce qui a été saisi, rien d'autre ; modifier ou terminer. */
function SessionDetails({ summary, onAction }: { summary: string[]; onAction: () => void }) {
  const run = (open: () => void) => () => {
    onAction();
    open();
  };
  const ui = useUiStore.getState;
  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-live-text">
        <LiveDot />
        ÉVÉNEMENT ACTIF
      </p>
      <ul className="flex flex-col gap-0.5 text-subheadline">
        {summary.map((part) => (
          <li key={part}>{part}</li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" onClick={run(() => ui().setSessionDialogOpen(true))}>
          Modifier
        </Button>
        <Button size="sm" variant="secondary" onClick={run(() => ui().setEndSessionOpen(true))}>
          Terminer
        </Button>
      </div>
    </div>
  );
}

/** Ouvre le détail : feuille sur téléphone, fenêtre ancrée à la pastille ailleurs. */
function DetailsPanel({ trigger, summary }: { trigger: ReactNode; summary: string[] }) {
  const mobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const details = <SessionDetails summary={summary} onAction={() => setOpen(false)} />;
  if (mobile) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>{TITLE}</DialogTitle>
          {details}
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="end" aria-label={TITLE}>
        {details}
      </PopoverContent>
    </Popover>
  );
}

/**
 * Session Live (section 12.3, refonte R2) : pastille dans la barre de navigation, en LIVE SHOW
 * uniquement. Elle ne prend plus de hauteur sous la barre. Sans session : bouton pour en
 * démarrer une. Avec une session : point rouge qui pulse, événement et ville ; un clic ouvre
 * le détail (diffusion, Modifier, Terminer).
 */
export function LiveSessionPill() {
  const session = useLiveSession();
  const mobile = useIsMobile();
  if (session === undefined) return null;
  const startLabel = "Démarrer une Session Live";

  if (!session) {
    const start = () => useUiStore.getState().setSessionDialogOpen(true);
    return (
      <section aria-label={TITLE} className="flex items-center">
        {mobile ? (
          <button
            type="button"
            onClick={start}
            className={cn(phoneButton, "text-accent-text")}
            aria-label={startLabel}
          >
            <Radio className="size-5" aria-hidden="true" />
          </button>
        ) : (
          <Button size="sm" variant="secondary" onClick={start} aria-label={startLabel}>
            <Radio aria-hidden="true" />
            Session Live
          </Button>
        )}
      </section>
    );
  }

  const summary = sessionSummary(session);
  const label = `Session Live en cours : ${summary.join(" · ")}`;
  const trigger = mobile ? (
    <button type="button" className={cn(phoneButton, "text-live-text")} aria-label={label}>
      <Radio className="size-5" aria-hidden="true" />
      <LiveDot className="absolute top-1.5 right-1.5 size-1.5" />
    </button>
  ) : (
    <button
      type="button"
      aria-label={label}
      className="inline-flex h-8 max-w-64 cursor-pointer items-center gap-2 rounded-md border border-separator bg-surface px-2.5 text-13 font-medium hover:bg-fill focus-visible:ring-3 focus-visible:ring-[color-mix(in_srgb,var(--label)_18%,transparent)] focus-visible:outline-none data-[state=open]:bg-fill"
    >
      <LiveDot />
      <span className="truncate">{summary.slice(0, 2).join(" · ")}</span>
      <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
    </button>
  );

  return (
    <section aria-label={TITLE} className="flex min-w-0 items-center">
      <DetailsPanel trigger={trigger} summary={summary} />
    </section>
  );
}
