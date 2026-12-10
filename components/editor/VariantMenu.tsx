"use client";

import { Ellipsis, Library, Megaphone, Send, Star, Undo2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip } from "@/components/ui/tooltip";
import type { PlanAction } from "@/components/calendar/usePlanAction";
import type { Generation } from "@/types/domain";

/** Catégories d'annonce de combat : point d'entrée d'une campagne (section 8.2). */
const CAMPAIGN_SOURCES = new Set(["daily_fight_announce", "daily_main_event"]);

interface VariantMenuProps {
  generation: Generation;
  /** Variante validée ou publiée (la variante finale de la génération). */
  validated: boolean;
  /** Variante finale d'une génération validée : sa validation peut être retirée. */
  canReopen: boolean;
  plan: PlanAction;
  onKeepHook: () => void;
  onLibrary: () => void;
  onPublish: () => void;
  onReopen: () => void;
}

/**
 * « Plus d'actions » d'une variante (refonte R4) : tout ce qui n'est ni Copier ni Valider.
 * Planifier n'y figure qu'avant la validation ; ensuite, le bouton est visible sur la carte.
 */
export function VariantMenu({
  generation,
  validated,
  canReopen,
  plan,
  onKeepHook,
  onLibrary,
  onPublish,
  onReopen,
}: VariantMenuProps) {
  const published = generation.status === "published";
  return (
    <DropdownMenu>
      <Tooltip content="Plus d'actions" side="top">
        <DropdownMenuTrigger asChild>
          <Button size="icon" variant="ghost" className="size-8" aria-label="Plus d'actions">
            <Ellipsis aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
      </Tooltip>
      <DropdownMenuContent align="end" className="min-w-60">
        {validated ? null : (
          <DropdownMenuItem onSelect={plan.run}>
            {plan.icon}
            {plan.label}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={onKeepHook}>
          <Star aria-hidden="true" />
          Garder l&apos;accroche
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onLibrary}>
          <Library aria-hidden="true" />
          {generation.savedToLibraryId
            ? "Enregistrer à nouveau"
            : "Enregistrer dans la bibliothèque"}
        </DropdownMenuItem>
        {validated && CAMPAIGN_SOURCES.has(generation.brief.categoryId) ? (
          <DropdownMenuItem asChild>
            <Link href={`/campaigns/new?source=generation:${generation.id}`}>
              <Megaphone aria-hidden="true" />
              Créer la campagne de ce combat
            </Link>
          </DropdownMenuItem>
        ) : null}
        {!published || canReopen ? <DropdownMenuSeparator /> : null}
        {published ? null : (
          <DropdownMenuItem onSelect={onPublish}>
            <Send aria-hidden="true" />
            Marquer comme publié…
          </DropdownMenuItem>
        )}
        {canReopen ? (
          <DropdownMenuItem onSelect={onReopen}>
            <Undo2 aria-hidden="true" />
            Retirer la validation
          </DropdownMenuItem>
        ) : null}
        {published ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Publiée le {generation.publishedAt}</DropdownMenuLabel>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
