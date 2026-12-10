"use client";

import { CalendarCheck, CalendarPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useCalendarData } from "@/hooks/useCalendarData";
import { useRepository } from "@/hooks/useRepository";
import { saveItem } from "@/lib/calendar/actions";
import { attachGeneration } from "@/lib/calendar/items";
import { toast } from "@/stores/toast.store";
import type { Generation } from "@/types/domain";
import { PlanSheet } from "./PlanSheet";
import { useLinkedItem } from "./useLinkedItem";

export interface PlanAction {
  label: string;
  icon: ReactNode;
  run: () => void;
  /** Feuille « Planifier », à rendre hors du menu qui a lancé l'action. */
  sheet: ReactNode;
}

/**
 * « Planifier » une variante ; « Enregistrer dans l'élément » quand le Studio a été ouvert
 * depuis un élément du calendrier (section 7.6). Le déclencheur (bouton ou entrée de menu)
 * reste au choix de l'écran.
 */
export function usePlanAction(generation: Generation, text: string): PlanAction {
  const repository = useRepository();
  const router = useRouter();
  const data = useCalendarData();
  const { item: linked } = useLinkedItem();
  const [open, setOpen] = useState(false);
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

  const sheet =
    open && !linked ? (
      <PlanSheet
        generation={generation}
        text={text}
        timeZone={timeZone}
        onClose={() => setOpen(false)}
      />
    ) : null;

  return linked
    ? {
        label: "Enregistrer dans l'élément",
        icon: <CalendarCheck aria-hidden="true" />,
        run: () => void saveInto(),
        sheet,
      }
    : {
        label: "Planifier",
        icon: <CalendarPlus aria-hidden="true" />,
        run: () => setOpen(true),
        sheet,
      };
}
