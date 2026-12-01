"use client";

import {
  CalendarPlus,
  Copy,
  CopyPlus,
  ExternalLink,
  PenLine,
  Send,
  SquarePen,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/directory/ConfirmDialog";
import { copyText } from "@/components/editor/VariantActions";
import { Button } from "@/components/ui/button";
import { useRepository } from "@/hooks/useRepository";
import { applyEdit, restoreSnapshot, saveItem } from "@/lib/calendar/actions";
import { removeItem, type EditScope } from "@/lib/calendar/edit";
import { downloadIcs } from "@/lib/calendar/export";
import { googleCalendarUrl } from "@/lib/calendar/ics";
import { duplicateItem } from "@/lib/calendar/items";
import type { CalendarEntry } from "@/lib/calendar/views";
import type { Settings } from "@/types/domain";
import type { Reminder } from "@/types/v2";
import { toast } from "@/stores/toast.store";
import { ScopeSheet } from "./ScopeSheet";
import { useOpenInStudio } from "./useOpenInStudio";

/** Boutons de la fiche (section 7.4). */
export function ItemSheetActions({
  entry,
  reminders,
  settings,
  timeZone,
  onEdit,
  onPublish,
  onClose,
}: {
  entry: CalendarEntry;
  reminders: readonly Reminder[];
  settings: Settings;
  timeZone: string;
  onEdit: () => void;
  onPublish: () => void;
  onClose: () => void;
}) {
  const repository = useRepository();
  const openInStudio = useOpenInStudio();
  const [dialog, setDialog] = useState<"delete" | null>(null);
  const { item } = entry;
  const own = reminders.filter((r) => r.calendarItemId === item.id);
  const series = Boolean(item.rrule && entry.occurrence);
  const google = googleCalendarUrl(item, timeZone);
  const options = () => ({ now: new Date(), timeZone, makeId: () => crypto.randomUUID() });

  const remove = async (scope: EditScope) => {
    if (!repository) return;
    const snapshot = await applyEdit(
      repository,
      removeItem(item, { ...options(), scope, occurrence: entry.occurrence }),
      options(),
    );
    onClose();
    toast("Élément supprimé.", "neutral", {
      label: "Annuler",
      onClick: () => void restoreSnapshot(repository, snapshot),
    });
  };

  const duplicate = async () => {
    if (!repository) return;
    const { now } = options();
    const copy = duplicateItem(item, now, crypto.randomUUID());
    await saveItem(repository, copy, { now, timeZone, offsets: own.map((r) => r.offsetMinutes) });
    toast(`Dupliqué : « ${copy.title} »`, "success");
    onClose();
  };

  const exportIcs = async () => {
    const error = await downloadIcs([item], own, timeZone, item.title);
    toast(
      error ?? "Fichier .ics téléchargé : ouvrez-le pour l'ajouter à votre calendrier.",
      error ? "danger" : "success",
    );
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          onClick={() => {
            openInStudio(item);
            onClose();
          }}
        >
          <PenLine aria-hidden="true" /> Ouvrir dans le Studio
        </Button>
        <Button
          variant="secondary"
          disabled={!item.finalText}
          onClick={() => void copyText(item.finalText ?? "", settings.french.socialCompat)}
        >
          <Copy aria-hidden="true" /> Copier le texte
        </Button>
        {item.status !== "published" ? (
          <Button onClick={onPublish}>
            <Send aria-hidden="true" /> Marquer comme publié
          </Button>
        ) : null}
        <Button variant="secondary" onClick={onEdit}>
          <SquarePen aria-hidden="true" /> Modifier
        </Button>
        <Button variant="secondary" disabled={!item.scheduledAt} onClick={() => void exportIcs()}>
          <CalendarPlus aria-hidden="true" /> Ajouter à mon calendrier
        </Button>
        {google ? (
          <Button variant="secondary" asChild>
            <a href={google} target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden="true" /> Google Agenda
            </a>
          </Button>
        ) : null}
        <Button variant="secondary" onClick={() => void duplicate()}>
          <CopyPlus aria-hidden="true" /> Dupliquer
        </Button>
        <Button variant="destructive" onClick={() => setDialog("delete")}>
          <Trash2 aria-hidden="true" /> Supprimer
        </Button>
      </div>
      {series ? (
        <ScopeSheet
          open={dialog === "delete"}
          title="Supprimer l'élément"
          destructive
          onChoose={(scope) => void remove(scope)}
          onClose={() => setDialog(null)}
        />
      ) : (
        <ConfirmDialog
          open={dialog === "delete"}
          title={`Supprimer « ${item.title} » ?`}
          description="L'élément et ses rappels sont retirés du calendrier."
          confirmLabel="Supprimer"
          onConfirm={() => void remove("all")}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
