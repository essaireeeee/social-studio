"use client";

import { Ellipsis, SquarePen, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip } from "@/components/ui/tooltip";

/**
 * « Plus d'actions » d'une étape de campagne (refonte R7) : Modifier ouvre la feuille de
 * l'étape ; Retirer la sort du plan (réversible par « Rétablir »), absent une fois l'étape
 * au calendrier.
 */
export function StepMenu({
  title,
  onEdit,
  onRemove,
}: {
  title: string;
  onEdit: () => void;
  /** Absent : l'étape ne peut plus être retirée. */
  onRemove?: () => void;
}) {
  return (
    <DropdownMenu>
      <Tooltip content="Plus d'actions" side="top">
        <DropdownMenuTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            className="size-8"
            aria-label={`Plus d'actions : ${title}`}
          >
            <Ellipsis aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
      </Tooltip>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuItem onSelect={onEdit}>
          <SquarePen aria-hidden="true" />
          Modifier…
        </DropdownMenuItem>
        {onRemove ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onRemove}>
              <X aria-hidden="true" />
              Retirer du plan
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
