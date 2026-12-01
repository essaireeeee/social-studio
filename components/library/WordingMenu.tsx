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
import { DropdownMenu } from "radix-ui";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { Wording } from "@/types/domain";

export type WordingAction =
  "consult" | "edit" | "duplicate" | "copy" | "reference" | "stats" | "delete";

const itemClass =
  "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 outline-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[highlighted]:bg-fill [&_svg]:size-4 [&_svg]:text-muted-foreground";

function Item({
  icon,
  children,
  onSelect,
  danger,
}: {
  icon: ReactNode;
  children: ReactNode;
  onSelect: () => void;
  danger?: boolean;
}) {
  return (
    <DropdownMenu.Item
      onSelect={onSelect}
      className={danger ? `${itemClass} text-danger` : itemClass}
    >
      {icon}
      {children}
    </DropdownMenu.Item>
  );
}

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
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button size="icon" variant="ghost" aria-label="Actions de la publication">
          <Ellipsis aria-hidden="true" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          className="z-50 min-w-52 rounded-md border border-border bg-popover p-1 text-13 shadow-float"
        >
          <Item icon={<Eye aria-hidden="true" />} onSelect={run("consult")}>
            Consulter
          </Item>
          <Item icon={<PenLine aria-hidden="true" />} onSelect={run("edit")}>
            Modifier
          </Item>
          <Item icon={<CopyPlus aria-hidden="true" />} onSelect={run("duplicate")}>
            Dupliquer
          </Item>
          <Item icon={<Copy aria-hidden="true" />} onSelect={run("copy")}>
            Copier le texte
          </Item>
          {campaignSource ? (
            <Item
              icon={<Megaphone aria-hidden="true" />}
              onSelect={() => router.push(`/campaigns/new?source=wording:${wording.id}`)}
            >
              Créer la campagne de ce combat
            </Item>
          ) : null}
          {wording.status === "published" && !wording.isDemo ? (
            <Item icon={<ChartColumn aria-hidden="true" />} onSelect={run("stats")}>
              Statistiques
            </Item>
          ) : null}
          <DropdownMenu.CheckboxItem
            checked={wording.isReference}
            disabled={wording.isDemo && !wording.isReference}
            onSelect={run("reference")}
            className={itemClass}
          >
            <Sparkles aria-hidden="true" />
            Référence de style
            <span className="ml-auto text-xs text-muted-foreground">
              {wording.isReference ? "Oui" : "Non"}
            </span>
          </DropdownMenu.CheckboxItem>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <Item icon={<Trash2 aria-hidden="true" />} onSelect={run("delete")} danger>
            Supprimer…
          </Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
