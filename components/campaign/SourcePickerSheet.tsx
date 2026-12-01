"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Picker } from "@/components/ui/picker";
import { SheetActions } from "@/components/ui/sheet-actions";
import { eventLabelOf } from "@/lib/generation/native/context";
import { fighterName } from "@/lib/studio/fighter-search";
import type { Fighter, HexEvent } from "@/types/domain";

/** « + » de l'écran Campagnes : choisir un combat de fight card. */
export function SourcePickerSheet({
  events,
  fighters,
  onClose,
}: {
  events: readonly HexEvent[];
  fighters: readonly Fighter[];
  onClose: () => void;
}) {
  const router = useRouter();
  const withFights = events.filter((e) => e.fightCard.length > 0);
  const [eventId, setEventId] = useState(withFights[0]?.id ?? "");
  const [fight, setFight] = useState(0);
  const event = withFights.find((e) => e.id === eventId);
  const name = (id: string) => {
    const f = fighters.find((x) => x.id === id);
    return f ? fighterName(f) : "?";
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogTitle>Nouvelle campagne</DialogTitle>
        <DialogDescription>
          Choisissez le combat. Le plan s&apos;appuie sur les fiches des combattants et de
          l&apos;événement.
        </DialogDescription>
        {withFights.length === 0 ? (
          <p className="text-subheadline text-muted-foreground">
            Aucune fight card : ajoutez les combats dans la fiche de l&apos;événement, ou créez la
            campagne depuis une annonce de combat validée dans le Studio.
          </p>
        ) : (
          <>
            <label className="flex items-center justify-between gap-3 text-body">
              Événement
              <Picker
                value={eventId}
                onChange={(e) => {
                  setEventId(e.target.value);
                  setFight(0);
                }}
                className="w-56"
              >
                {withFights.map((e) => (
                  <option key={e.id} value={e.id}>
                    {eventLabelOf(e.name, e.number)}
                  </option>
                ))}
              </Picker>
            </label>
            <label className="flex items-center justify-between gap-3 text-body">
              Combat
              <Picker
                value={String(fight)}
                onChange={(e) => setFight(Number(e.target.value))}
                className="w-56"
              >
                {event?.fightCard.map((f, i) => (
                  <option key={`${f.fighterAId}-${f.fighterBId}`} value={i}>
                    {name(f.fighterAId)} contre {name(f.fighterBId)}
                  </option>
                ))}
              </Picker>
            </label>
          </>
        )}
        <SheetActions>
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button
            disabled={!event}
            onClick={() => router.push(`/campaigns/new?source=fight:${eventId}:${fight}`)}
          >
            Continuer
          </Button>
        </SheetActions>
      </DialogContent>
    </Dialog>
  );
}
