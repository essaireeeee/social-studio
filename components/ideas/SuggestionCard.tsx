"use client";

import { CalendarPlus, Clock, ExternalLink, PenLine, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SwipeActions } from "@/components/ui/swipe-actions";
import { relativeDay } from "@/lib/calendar/labels";
import type { DayKey } from "@/lib/calendar/time";
import { getCategory } from "@/lib/categories/registry";
import type { SnoozeChoice } from "@/lib/suggestions/actions";
import type { DismissReason } from "@/lib/suggestions/engine";
import {
  DISMISS_LABELS,
  KIND_LABELS,
  PRIORITY_LABELS,
  SNOOZE_LABELS,
} from "@/lib/suggestions/labels";
import { isExternal, sourceHref } from "@/lib/suggestions/sources";
import { cn } from "@/lib/utils";
import type { Suggestion } from "@/types/v2";

const DOT = { high: "bg-danger-fill", medium: "bg-warning-fill", low: "bg-label-2" } as const;

export interface CardActions {
  write: (s: Suggestion) => void;
  plan: (s: Suggestion) => void;
  snooze: (s: Suggestion, choice: SnoozeChoice) => void;
  dismiss: (s: Suggestion, reason?: DismissReason) => void;
}

/** Carte d'idée (section 9.6) : pourquoi, d'où, et quatre actions. Glisser : droite = Planifier, gauche = Ignorer. */
export function SuggestionCard({
  suggestion: s,
  today,
  actions,
}: {
  suggestion: Suggestion;
  today: DayKey;
  actions: CardActions;
}) {
  const [sheet, setSheet] = useState<"snooze" | "dismiss" | null>(null);
  const title = s.refined?.title ?? s.title;
  const category = getCategory(s.categoryId);
  const date = s.suggestedDate ? relativeDay(s.suggestedDate.slice(0, 10), today) : undefined;
  const snoozed = s.status === "snoozed" && s.snoozedUntil;

  return (
    <article
      aria-label={title}
      data-testid="suggestion"
      data-kind={s.kind}
      className="overflow-hidden rounded-2xl bg-card squircle"
    >
      <SwipeActions
        label={`Actions : ${title}`}
        leading={[{ label: "Planifier", icon: CalendarPlus, onSelect: () => actions.plan(s) }]}
        trailing={[
          { label: "Ignorer", icon: X, destructive: true, onSelect: () => setSheet("dismiss") },
        ]}
      >
        <div className="flex flex-col gap-2 bg-card p-4">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-footnote text-muted-foreground">
            <span className={cn("size-2.5 rounded-full", DOT[s.priority])} aria-hidden="true" />
            <span className="sr-only">{PRIORITY_LABELS[s.priority]}.</span>
            <span>{KIND_LABELS[s.kind]}</span>
            <span aria-hidden="true">·</span>
            <span className={s.mode === "live" ? "text-live-text" : "text-daily-text"}>
              {s.mode === "live" ? "LIVE" : "DAILY"}
            </span>
            <span>{category?.label}</span>
            {date ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{date}</span>
              </>
            ) : null}
            {s.status === "new" ? <Badge variant="live">Nouveau</Badge> : null}
          </p>
          <h3 className="text-headline">{title}</h3>
          <p className="text-subheadline text-label-2">
            <span className="font-semibold">Pourquoi : </span>
            {s.why}
          </p>
          {s.refined ? (
            <p className="flex items-start gap-1.5 text-subheadline text-label-2">
              <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                <span className="font-semibold">Angle proposé par l&apos;IA : </span>
                {s.refined.angle}
              </span>
            </p>
          ) : null}
          <ul aria-label="Sources" className="flex flex-wrap gap-1.5">
            {s.sources.map((source) => (
              <li key={`${source.type}:${source.id}`}>
                <Link
                  href={sourceHref(source)}
                  {...(isExternal(source) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="inline-flex max-w-72 items-center gap-1 rounded-full bg-fill px-3 py-1 text-footnote text-accent-text hover:underline pointer-coarse:py-2"
                >
                  <span className="truncate">{source.label}</span>
                  {isExternal(source) ? (
                    <ExternalLink className="size-3.5 shrink-0" aria-label="(site externe)" />
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
          {snoozed ? (
            <p className="text-footnote text-muted-foreground">
              Reportée : revient {relativeDay(snoozed.slice(0, 10), today).toLowerCase()}.
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2 pt-1">
            <Button size="sm" onClick={() => actions.write(s)}>
              <PenLine aria-hidden="true" /> Rédiger
            </Button>
            <Button size="sm" variant="secondary" onClick={() => actions.plan(s)}>
              <CalendarPlus aria-hidden="true" /> Planifier
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setSheet("snooze")}>
              <Clock aria-hidden="true" /> Plus tard
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSheet("dismiss")}>
              <X aria-hidden="true" /> Ignorer
            </Button>
          </div>
        </div>
      </SwipeActions>
      <ActionSheet
        open={sheet === "snooze"}
        onClose={() => setSheet(null)}
        title="Revoir cette idée"
        actions={(Object.keys(SNOOZE_LABELS) as SnoozeChoice[]).map((choice) => ({
          label: SNOOZE_LABELS[choice],
          onSelect: () => {
            setSheet(null);
            actions.snooze(s, choice);
          },
        }))}
      />
      <ActionSheet
        open={sheet === "dismiss"}
        onClose={() => setSheet(null)}
        title="Ignorer cette idée ?"
        description="Elle ne sera plus proposée. Le motif, facultatif, ajuste les idées proches."
        actions={[
          ...(Object.keys(DISMISS_LABELS) as DismissReason[]).map((reason) => ({
            label: DISMISS_LABELS[reason],
            onSelect: () => {
              setSheet(null);
              actions.dismiss(s, reason);
            },
          })),
          {
            label: "Ignorer sans motif",
            destructive: true,
            onSelect: () => {
              setSheet(null);
              actions.dismiss(s);
            },
          },
        ]}
      />
    </article>
  );
}
