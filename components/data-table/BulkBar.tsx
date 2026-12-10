import { X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface BulkBarProps {
  /** « 3 publications sélectionnées ». */
  summary: string;
  onClear: () => void;
  children: ReactNode;
}

/**
 * Barre des actions groupées (refonte R5) : placée sous la table et collée au bas de l'écran
 * tant qu'une ligne est cochée (`sticky`). Elle reste dans la colonne de contenu, ne couvre pas
 * la barre latérale et ne décale pas la table au premier clic. Boutons neutres.
 */
export function BulkBar({ summary, onClear, children }: BulkBarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Actions sur la sélection"
      className="sticky bottom-4 z-30 mx-auto flex w-fit max-w-full flex-wrap items-center gap-2 rounded-lg border border-separator bg-popover px-3 py-2 shadow-float"
    >
      <span className="pr-1 text-13 font-medium" aria-live="polite">
        {summary}
      </span>
      {children}
      <Button variant="ghost" size="sm" onClick={onClear}>
        <X aria-hidden="true" />
        Désélectionner
      </Button>
    </div>
  );
}
