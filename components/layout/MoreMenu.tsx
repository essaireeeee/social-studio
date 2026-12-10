"use client";

import { Ellipsis } from "lucide-react";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAiOverview } from "@/hooks/useAiOverview";
import { useNow } from "@/hooks/useNow";
import { useActiveUser } from "@/hooks/useRepository";
import { syncLabel } from "@/lib/shell/sync-label";
import { useDataStore } from "@/stores/data.store";
import { useUiStore } from "@/stores/ui.store";

/** Ligne à deux colonnes : libellé à gauche, valeur grise à droite. */
const row = "justify-between gap-6 text-body";

/**
 * Menu « ⋯ » de la barre de navigation sur téléphone (refonte R7, sur `ui/dropdown-menu`) :
 * recherche, état du moteur et de la sauvegarde, profil.
 */
export function MoreMenu() {
  const { indicator } = useAiOverview();
  const sync = useDataStore((s) => s.fileSync);
  const now = useNow();
  const user = useActiveUser();
  return (
    <DropdownMenu>
      {/* Bouton de barre iOS, teinté comme ses voisins (retour, thème) sur téléphone. */}
      <DropdownMenuTrigger
        className="flex size-11 cursor-pointer items-center justify-center rounded-full text-accent-text hover:bg-fill active:opacity-60"
        aria-label="Plus d'actions"
      >
        <Ellipsis className="size-5" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="min-w-64">
        <DropdownMenuItem
          className={row}
          onSelect={() => useUiStore.getState().setCommandOpen(true)}
        >
          Rechercher
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className={row} asChild>
          <Link href="/settings/ai">
            Moteur
            <span className="text-muted-foreground">{indicator.text}</span>
          </Link>
        </DropdownMenuItem>
        {/* État affiché, pas une action : lisible à pleine opacité. */}
        <DropdownMenuItem className={`${row} cursor-default data-[disabled]:opacity-100`} disabled>
          Sauvegarde
          <span className="text-subheadline text-muted-foreground">
            {syncLabel(sync, now).text}
          </span>
        </DropdownMenuItem>
        {user ? (
          <DropdownMenuItem className={row} asChild>
            <Link href="/settings/users">
              Profil
              <span className="text-muted-foreground">{user.name}</span>
            </Link>
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
