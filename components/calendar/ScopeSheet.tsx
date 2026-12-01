"use client";

import { ActionSheet } from "@/components/ui/action-sheet";
import type { EditScope } from "@/lib/calendar/edit";

/** Modifier ou supprimer une occurrence d'une série : « Cette occurrence / Toutes les suivantes ». */
export function ScopeSheet({
  open,
  title,
  destructive = false,
  onChoose,
  onClose,
}: {
  open: boolean;
  title: string;
  destructive?: boolean;
  onChoose: (scope: EditScope) => void;
  onClose: () => void;
}) {
  return (
    <ActionSheet
      open={open}
      onClose={onClose}
      title={title}
      description="Cet élément se répète."
      actions={[
        { label: "Cette occurrence", onSelect: () => onChoose("this"), destructive },
        { label: "Toutes les suivantes", onSelect: () => onChoose("following"), destructive },
      ]}
    />
  );
}
