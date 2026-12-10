"use client";

import {
  ChartColumn,
  Copy,
  CopyPlus,
  Ellipsis,
  Eye,
  Megaphone,
  PenLine,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Wording } from "@/types/domain";

export type WordingAction =
  "consult" | "edit" | "duplicate" | "copy" | "reference" | "stats" | "delete";

/** Actions d'une publication (section 14.1). */
export function WordingMenu({
  wording,
  onAction,
}: {
  wording: Wording;
  onAction: (action: WordingAction, wording: Wording) => void;
}) {
  const run = (action: WordingAction) => () => onAction(action, wording);
  const router = useRouter();
  // Annonce de combat avec ses deux combattants liés : point d'entrée d'une campagne (8.2).
  const campaignSource =
    ["daily_fight_announce", "daily_main_event"].includes(wording.categoryId) &&
    wording.fighterIds.length >= 2;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon" variant="ghost" aria-label="Actions de la publication">
          <Ellipsis aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuItem onSelect={run("consult")}>
          <Eye aria-hidden="true" />
          Consulter
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={run("edit")}>
          <PenLine aria-hidden="true" />
          Modifier
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={run("duplicate")}>
          <CopyPlus aria-hidden="true" />
          Dupliquer
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={run("copy")}>
          <Copy aria-hidden="true" />
          Copier le texte
        </DropdownMenuItem>
        {campaignSource ? (
          <DropdownMenuItem
            onSelect={() => router.push(`/campaigns/new?source=wording:${wording.id}`)}
          >
            <Megaphone aria-hidden="true" />
            Créer la campagne de ce combat
          </DropdownMenuItem>
        ) : null}
        {wording.status === "published" && !wording.isDemo ? (
          <DropdownMenuItem onSelect={run("stats")}>
            <ChartColumn aria-hidden="true" />
            Statistiques
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuCheckboxItem
          checked={wording.isReference}
          disabled={wording.isDemo && !wording.isReference}
          onSelect={run("reference")}
        >
          <Sparkles aria-hidden="true" />
          Référence de style
          <span className="ml-auto text-xs text-muted-foreground">
            {wording.isReference ? "Oui" : "Non"}
          </span>
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={run("delete")}>
          <Trash2 aria-hidden="true" />
          Supprimer…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
