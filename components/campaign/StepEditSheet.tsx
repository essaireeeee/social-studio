"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Picker } from "@/components/ui/picker";
import { SheetActions } from "@/components/ui/sheet-actions";
import { Stepper } from "@/components/ui/stepper";
import { FORMAT_LABELS } from "@/lib/calendar/items";
import { isMilestone, PLATFORMS_BY_FORMAT, relativeLabel } from "@/lib/campaign/planner";
import { ContentFormatSchema, type CampaignStep, type ContentFormat } from "@/types/v2";

/** Modifier une étape : angle, jour (J-n), format. Une étape liée à un jalon garde sa date. */
export function StepEditSheet({
  step,
  onSave,
  onClose,
}: {
  step: CampaignStep;
  onSave: (patch: Partial<CampaignStep>) => void;
  onClose: () => void;
}) {
  const [angle, setAngle] = useState(step.angle);
  const [relativeDay, setRelativeDay] = useState(step.relativeDay);
  const [format, setFormat] = useState<ContentFormat>(step.format ?? "post");
  const locked = isMilestone(step.dependsOn);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{step.title}</DialogTitle>
        <label className="flex flex-col gap-1 text-footnote text-muted-foreground">
          Angle de l&apos;étape
          <Input value={angle} onChange={(e) => setAngle(e.target.value)} />
        </label>
        {locked ? (
          <p className="text-footnote text-muted-foreground">
            Date fixée par le jalon de la fiche événement : modifiez la fiche pour la changer.
          </p>
        ) : (
          <div className="flex items-center justify-between gap-3 text-body">
            <span>Jour par rapport à l&apos;événement : {relativeLabel(relativeDay)}</span>
            <Stepper
              label="Jour par rapport à l'événement"
              value={relativeDay}
              min={-120}
              max={14}
              onChange={setRelativeDay}
            />
          </div>
        )}
        <label className="flex items-center justify-between gap-3 text-body">
          Format
          <Picker
            value={format}
            onChange={(e) => setFormat(e.target.value as ContentFormat)}
            className="w-40"
          >
            {ContentFormatSchema.options.map((f) => (
              <option key={f} value={f}>
                {FORMAT_LABELS[f]}
              </option>
            ))}
          </Picker>
        </label>
        <SheetActions>
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button
            onClick={() => {
              onSave({
                angle: angle.trim(),
                relativeDay,
                format,
                platforms: format === step.format ? step.platforms : PLATFORMS_BY_FORMAT[format],
                note: relativeDay !== step.relativeDay ? undefined : step.note,
              });
              onClose();
            }}
          >
            Enregistrer
          </Button>
        </SheetActions>
      </DialogContent>
    </Dialog>
  );
}
