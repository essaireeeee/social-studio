"use client";

import { CalendarPlus, CalendarCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useCalendarData } from "@/hooks/useCalendarData";
import { useRepository } from "@/hooks/useRepository";
import { saveItem } from "@/lib/calendar/actions";
import { attachGeneration } from "@/lib/calendar/items";
import { toast } from "@/stores/toast.store";
import type { Generation } from "@/types/domain";
import { PlanSheet } from "./PlanSheet";
import { useLinkedItem } from "./useLinkedItem";

/**
 * « Planifier » sur une variante ; « Enregistrer dans l'élément » quand le Studio a été ouvert
 * depuis un élément du calendrier (section 7.6).
 */
export function PlanButton({
  generation,
  text,
  open,
  onOpenChange,
}: {
  generation: Generation;
  text: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const repository = useRepository();
  const router = useRouter();
  const data = useCalendarData();
  const { item: linked } = useLinkedItem();
  const timeZone = data?.timeZone ?? "Europe/Paris";

  const saveInto = async () => {
    if (!repository || !linked) return;
    const now = new Date();
    await saveItem(repository, attachGeneration(linked, generation, text, now), { now, timeZone });
    toast(`Enregistré dans « ${linked.title} ».`, "success", {
      label: "Voir le calendrier",
      onClick: () => router.push("/calendar"),
    });
  };

  return (
    <>
      {linked ? (
        <Button size="sm" variant="secondary" onClick={() => void saveInto()}>
          <CalendarCheck aria-hidden="true" />
          Enregistrer dans l&apos;élément
        </Button>
      ) : (
        <Button size="sm" variant="secondary" onClick={() => onOpenChange(true)}>
          <CalendarPlus aria-hidden="true" />
          Planifier
        </Button>
      )}
      {open && !linked ? (
        <PlanSheet
          generation={generation}
          text={text}
          timeZone={timeZone}
          onClose={() => onOpenChange(false)}
        />
      ) : null}
    </>
  );
}
