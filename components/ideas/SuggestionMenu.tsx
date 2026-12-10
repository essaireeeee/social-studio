"use client";

import { CalendarPlus, Clock, Ellipsis, X } from "lucide-react";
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
 * « Plus d'actions » d'une idée (refonte R6) : tout sauf Rédiger. Plus tard et Ignorer
 * ouvrent une feuille de choix, d'où les points de suspension.
 */
export function SuggestionMenu({
  onPlan,
  onSnooze,
  onDismiss,
}: {
  onPlan: () => void;
  onSnooze: () => void;
  onDismiss: () => void;
}) {
  return (
    <DropdownMenu>
      <Tooltip content="Plus d'actions" side="top">
        <DropdownMenuTrigger asChild>
          <Button size="icon" variant="ghost" className="size-8" aria-label="Plus d'actions">
            <Ellipsis aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
      </Tooltip>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuItem onSelect={onPlan}>
          <CalendarPlus aria-hidden="true" />
          Planifier
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onSnooze}>
          <Clock aria-hidden="true" />
          Plus tard…
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onDismiss}>
          <X aria-hidden="true" />
          Ignorer…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
