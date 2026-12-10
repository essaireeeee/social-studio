import type { ReactNode } from "react";
import { LargeTitle } from "@/components/layout/ScreenTitle";
import { cn } from "@/lib/utils";

/**
 * Page d'une section des Paramètres (refonte R7, modèle shadcn-admin) : titre, description,
 * filet, puis les blocs. La navigation verticale entre sections est celle de la barre latérale
 * (groupe Paramètres) sur ordinateur, le retour « Paramètres » sur téléphone.
 */
export function SettingsScreen({
  title,
  description,
  aside,
  wide = false,
  children,
}: {
  title: string;
  description: ReactNode;
  /** Élément aligné à droite du titre (badge d'état). */
  aside?: ReactNode;
  /** Largeur de 896 px au lieu de 768 px, pour une grille de deux cartes. */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full flex-col gap-6 px-4 pt-3 pb-10 sm:px-6",
        wide ? "max-w-4xl" : "max-w-3xl",
      )}
    >
      <header className="flex flex-col gap-2 border-b border-separator pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <LargeTitle>{title}</LargeTitle>
          <div className="flex max-w-2xl flex-col gap-2 text-subheadline text-muted-foreground">
            {typeof description === "string" ? <p>{description}</p> : description}
          </div>
        </div>
        {aside}
      </header>
      {children}
    </div>
  );
}

/** Carte d'un bloc de réglages : surface plate, bordure de 1 px. */
export const settingsCard = "rounded-lg border border-separator bg-surface";

/** Liste de lignes séparées par un filet, dans une carte bordée (profils, sources). */
export const settingsList =
  "flex flex-col divide-y divide-separator rounded-lg border border-separator bg-surface";
