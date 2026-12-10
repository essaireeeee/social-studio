"use client";

import { Download, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { BulkBar } from "@/components/data-table/BulkBar";
import { downloadFile } from "@/components/settings/data/download";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Button } from "@/components/ui/button";
import { useRepository } from "@/hooks/useRepository";
import type { LibraryData } from "@/hooks/useLibraryData";
import { exportFileName, libraryCsv } from "@/lib/data/export";
import { plural } from "@/lib/format";
import { deleteWordings, setReferences } from "@/lib/library/actions";
import { exportable, referenceMessage } from "@/lib/library/selection";
import { toast } from "@/stores/toast.store";
import type { Wording } from "@/types/domain";

interface LibraryBulkBarProps {
  selection: readonly Wording[];
  data: LibraryData;
  onClear: () => void;
}

const failed = (error: unknown) =>
  toast(error instanceof Error ? error.message : "Action impossible.", "danger");

/** Actions groupées de la Bibliothèque : références de style, export CSV, suppression. */
export function LibraryBulkBar({ selection, data, onClear }: LibraryBulkBarProps) {
  const repository = useRepository();
  const [confirming, setConfirming] = useState(false);
  const count = selection.length;

  const references = async (value: boolean) => {
    if (!repository) return;
    try {
      const plan = await setReferences(repository, selection, value);
      toast(referenceMessage(plan, value), plan.changed.length > 0 ? "success" : "neutral");
    } catch (error) {
      failed(error);
    }
  };

  const exportCsv = () => {
    const rows = exportable(selection);
    if (rows.length === 0) {
      toast("Les exemples fictifs ne sont jamais exportés.", "neutral");
      return;
    }
    downloadFile(
      exportFileName("bibliotheque-selection", "csv", new Date()),
      libraryCsv(rows, data),
      "text/csv;charset=utf-8",
    );
    toast(`${plural(rows.length, "publication exportée", "publications exportées")}`, "success");
  };

  const remove = async () => {
    if (!repository) return;
    try {
      await deleteWordings(
        repository,
        selection.map((w) => w.id),
      );
      toast(plural(count, "publication supprimée", "publications supprimées"), "success");
      onClear();
    } catch (error) {
      failed(error);
    }
  };

  return (
    <>
      <BulkBar
        summary={plural(count, "publication sélectionnée", "publications sélectionnées")}
        onClear={onClear}
      >
        <Button variant="secondary" size="sm" onClick={() => void references(true)}>
          <Sparkles aria-hidden="true" />
          Ajouter aux références
        </Button>
        <Button variant="secondary" size="sm" onClick={() => void references(false)}>
          Retirer des références
        </Button>
        <Button variant="secondary" size="sm" onClick={exportCsv}>
          <Download aria-hidden="true" />
          Exporter en CSV
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-danger"
          onClick={() => setConfirming(true)}
        >
          <Trash2 aria-hidden="true" />
          Supprimer…
        </Button>
      </BulkBar>
      <ActionSheet
        open={confirming}
        onClose={() => setConfirming(false)}
        title={`Supprimer ${plural(count, "publication")} ?`}
        description="Elles seront retirées de la bibliothèque, de l'ADN éditorial et de la recherche de références. Cette action est définitive."
        actions={[{ label: "Supprimer", destructive: true, onSelect: () => void remove() }]}
      />
    </>
  );
}
