"use client";

import { CalendarCheck, CalendarPlus, Check, PenLine, SquarePen, Undo2, X } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FORMAT_LABELS, PLATFORM_LABELS } from "@/lib/calendar/items";
import { hourLabel, longDay } from "@/lib/calendar/labels";
import { MILESTONE_LABELS, STEP_STATUS_LABELS } from "@/lib/campaign/labels";
import { isMilestone, relativeLabel } from "@/lib/campaign/planner";
import { cn } from "@/lib/utils";
import type { CampaignStep } from "@/types/v2";

/** Une étape de la frise (section 8.6) : quand, quoi, statut, actions. */
export function StepRow({
  step,
  day,
  datedEvent,
  onAccept,
  onRemove,
  onRestore,
  onEdit,
  onWrite,
  onSchedule,
}: {
  step: CampaignStep;
  /** Jour de l'étape, ou `undefined` (plan relatif, jalon non confirmé). */
  day?: string;
  datedEvent: boolean;
  onAccept: () => void;
  onRemove: () => void;
  onRestore: () => void;
  onEdit: () => void;
  onWrite: () => void;
  onSchedule: () => void;
}) {
  const removed = step.status === "removed";
  const pending = isMilestone(step.dependsOn) && !day && datedEvent;
  const when = day
    ? `${longDay(day)}${step.suggestedTime ? `, ${hourLabel(step.suggestedTime)}` : ""}`
    : pending
      ? `À confirmer : ${MILESTONE_LABELS[step.dependsOn!]} non confirmée`
      : relativeLabel(step.relativeDay);
  return (
    <li
      className={cn(
        "flex flex-col gap-2 border-l-2 py-3 pl-4",
        removed ? "border-separator opacity-60" : "border-accent",
      )}
      data-testid="campaign-step"
      data-status={step.status}
      aria-label={step.title}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span
          className={cn(
            "text-footnote font-medium",
            pending ? "text-warning" : "text-muted-foreground",
          )}
          data-testid="step-when"
        >
          {when}
        </span>
        <span className="flex flex-wrap gap-1">
          {step.proposedBy === "ai" ? <Badge variant="warning">Proposé par l&apos;IA</Badge> : null}
          <Badge variant={step.status === "scheduled" ? "success" : "neutral"}>
            {STEP_STATUS_LABELS[step.status]}
          </Badge>
        </span>
      </div>
      <p className={cn("text-headline", removed && "line-through")}>{step.title}</p>
      <p className="text-subheadline text-muted-foreground">
        {step.objective}
        {step.format ? ` · ${FORMAT_LABELS[step.format]}` : ""}
        {step.platforms.length
          ? ` · ${step.platforms.map((p) => PLATFORM_LABELS[p]).join(", ")}`
          : ""}
      </p>
      {step.angle ? <p className="text-subheadline">Angle : {step.angle}</p> : null}
      {step.reason ? (
        <p className="text-footnote text-muted-foreground">Pourquoi : {step.reason}</p>
      ) : null}
      {step.note ? <p className="text-footnote text-warning">{step.note}</p> : null}
      <div className="flex flex-wrap gap-1.5">
        {removed ? (
          <Button size="sm" variant="secondary" onClick={onRestore}>
            <Undo2 aria-hidden="true" /> Rétablir
          </Button>
        ) : (
          <>
            {step.status === "proposed" ? (
              <Button size="sm" onClick={onAccept}>
                <Check aria-hidden="true" /> Accepter
              </Button>
            ) : null}
            <Button size="sm" variant="secondary" onClick={onEdit}>
              <SquarePen aria-hidden="true" /> Modifier
            </Button>
            <Button size="sm" variant="secondary" onClick={onWrite}>
              <PenLine aria-hidden="true" /> Rédiger
            </Button>
            {step.calendarItemId ? (
              <Button size="sm" variant="ghost" asChild>
                <Link href="/calendar">
                  <CalendarCheck aria-hidden="true" /> Au calendrier
                </Link>
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={onSchedule}>
                <CalendarPlus aria-hidden="true" /> Planifier
              </Button>
            )}
            {step.status !== "scheduled" ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={onRemove}
                aria-label={`Retirer l'étape ${step.title}`}
              >
                <X aria-hidden="true" /> Retirer
              </Button>
            ) : null}
          </>
        )}
      </div>
    </li>
  );
}
