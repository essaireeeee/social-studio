"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";
import { BulkBar } from "@/components/data-table/BulkBar";
import { Button } from "@/components/ui/button";
import { useRepository } from "@/hooks/useRepository";
import { plural } from "@/lib/format";
import { bulkReferenceMessage, canAddAsReference, referenceEntryOf } from "@/lib/history/history";
import { saveToLibrary } from "@/lib/studio/actions";
import { toast } from "@/stores/toast.store";
import type { Generation } from "@/types/domain";

interface HistoryBulkBarProps {
  selection: readonly Generation[];
  onClear: () => void;
}

/**
 * Action groupée de l'Historique : « Ajouter comme référence » pour les générations validées
 * ou publiées qui ne sont pas encore dans la bibliothèque. Les autres sont ignorées et comptées.
 */
export function HistoryBulkBar({ selection, onClear }: HistoryBulkBarProps) {
  const repository = useRepository();
  const [busy, setBusy] = useState(false);
  const addable = selection.filter(canAddAsReference);

  const add = async () => {
    if (!repository) return;
    setBusy(true);
    let added = 0;
    try {
      for (const generation of addable) {
        await saveToLibrary(repository, generation, referenceEntryOf(generation));
        added += 1;
      }
      toast(
        bulkReferenceMessage(added, selection.length - added),
        added > 0 ? "success" : "neutral",
      );
      if (added > 0) onClear();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Ajout impossible.", "danger");
    } finally {
      setBusy(false);
    }
  };

  return (
    <BulkBar
      summary={plural(selection.length, "génération sélectionnée", "générations sélectionnées")}
      onClear={onClear}
    >
      <Button variant="secondary" size="sm" loading={busy} onClick={() => void add()}>
        <Sparkles aria-hidden="true" />
        Ajouter comme référence
      </Button>
    </BulkBar>
  );
}
