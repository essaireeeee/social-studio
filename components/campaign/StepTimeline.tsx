"use client";

import { useState } from "react";
import { PHASE_LABELS } from "@/lib/campaign/labels";
import { stepDay } from "@/lib/campaign/planner";
import type { HexEvent } from "@/types/domain";
import { CampaignPhaseSchema, type Campaign, type CampaignStep } from "@/types/v2";
import { StepEditSheet } from "./StepEditSheet";
import { StepRow } from "./StepRow";

/** Frise chronologique verticale des étapes, regroupées par phase (section 8.6). */
export function StepTimeline({
  campaign,
  event,
  timeZone,
  onStep,
  onWrite,
  onSchedule,
}: {
  campaign: Campaign;
  event?: HexEvent;
  timeZone: string;
  onStep: (step: CampaignStep, patch: Partial<CampaignStep>) => void;
  onWrite: (step: CampaignStep) => void;
  onSchedule: (step: CampaignStep) => void;
}) {
  const [editing, setEditing] = useState<CampaignStep | null>(null);
  const dated = Boolean(event?.date);
  return (
    <div className="flex flex-col gap-5">
      {CampaignPhaseSchema.options.map((phase) => {
        const steps = campaign.steps.filter((s) => s.phase === phase);
        if (!steps.length) return null;
        return (
          <section key={phase} aria-labelledby={`phase-${phase}`} className="flex flex-col gap-1.5">
            <h2
              id={`phase-${phase}`}
              className="px-4 text-footnote tracking-wide text-muted-foreground uppercase"
            >
              {PHASE_LABELS[phase]}
            </h2>
            <ol className="flex flex-col rounded-xl bg-surface px-4 py-1 md:rounded-lg md:border md:border-separator">
              {steps.map((step) => (
                <StepRow
                  key={step.id}
                  step={step}
                  day={stepDay(step, event, timeZone)}
                  datedEvent={dated}
                  onAccept={() => onStep(step, { status: "accepted" })}
                  onRemove={() => onStep(step, { status: "removed" })}
                  onRestore={() => onStep(step, { status: "proposed", note: undefined })}
                  onEdit={() => setEditing(step)}
                  onWrite={() => onWrite(step)}
                  onSchedule={() => onSchedule(step)}
                />
              ))}
            </ol>
          </section>
        );
      })}
      {editing ? (
        <StepEditSheet
          step={editing}
          onSave={(patch) => onStep(editing, patch)}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
}
