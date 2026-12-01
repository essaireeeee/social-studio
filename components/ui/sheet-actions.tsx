"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useInSheet } from "./dialog";

/**
 * Boutons d'un formulaire en feuille : collés en bas de la feuille sur mobile, pour rester
 * à portée de pouce même quand le formulaire défile ; en bas du dialogue ailleurs.
 */
export function SheetActions({ children }: { children: ReactNode }) {
  const inSheet = useInSheet();
  return (
    <div
      className={cn(
        "flex justify-end gap-2",
        inSheet &&
          "sticky bottom-[calc(-1rem-env(safe-area-inset-bottom))] z-10 -mx-4 border-t-[0.5px] border-separator bar-material px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]",
      )}
    >
      {children}
    </div>
  );
}
