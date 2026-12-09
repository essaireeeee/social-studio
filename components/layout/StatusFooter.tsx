"use client";

import Link from "next/link";
import { EngineIndicator } from "./EngineIndicator";
import { SyncIndicator } from "./SyncIndicator";
import { UserBadge } from "./UserBadge";

/**
 * Pied de la barre latérale : moteur actif, sauvegarde du fichier local, profil actif.
 * En colonne d'icônes : état de la sauvegarde (icône) et initiales du profil seulement.
 */
export function StatusFooter() {
  return (
    <div className="flex flex-col gap-1 border-t border-sidebar-border p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
      <div className="flex flex-wrap items-center gap-1.5 lg:sidebar-collapsed:justify-center">
        <span className="lg:sidebar-collapsed:hidden">
          <EngineIndicator />
        </span>
        <SyncIndicator />
      </div>
      <Link
        href="/settings/users"
        className="flex items-center gap-2 rounded-md p-1 hover:bg-sidebar-accent lg:sidebar-collapsed:justify-center lg:sidebar-collapsed:p-0.5"
        title="Changer de profil"
      >
        <UserBadge />
      </Link>
    </div>
  );
}
