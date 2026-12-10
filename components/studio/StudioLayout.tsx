"use client";

import type { ReactNode } from "react";
import { DESKTOP_QUERY, useMedia } from "@/hooks/useMedia";
import { cn } from "@/lib/utils";
import { useStudioStore, type MobileTab } from "@/stores/studio.store";
import { StudioPanels } from "./StudioPanels";

const TABS: { id: MobileTab; label: string }[] = [
  { id: "brief", label: "1. Saisie" },
  { id: "results", label: "2. Résultats" },
  { id: "preview", label: "3. Aperçu" },
];

interface StudioLayoutProps {
  brief: ReactNode;
  wording: ReactNode;
  preview: ReactNode;
  onHelp: () => void;
}

/** Sous 1 024 px : trois onglets en contrôle segmenté sous la barre de navigation. */
function StudioTabs({ brief, wording, preview }: Omit<StudioLayoutProps, "onHelp">) {
  const tab = useStudioStore((s) => s.mobileTab);
  const badge = useStudioStore((s) => s.resultsBadge);
  const { setMobileTab } = useStudioStore.getState();
  const panels: { id: MobileTab; dom: string; label: string; content: ReactNode }[] = [
    { id: "brief", dom: "brief", label: "Brief", content: brief },
    { id: "results", dom: "results", label: "Wording Studio", content: wording },
    { id: "preview", dom: "preview", label: "Aperçu", content: preview },
  ];

  return (
    <div className="flex flex-col">
      <div className="sticky top-[calc(2.75rem+env(safe-area-inset-top))] z-20 bg-bg px-4 py-2 sm:px-6">
        <div
          role="tablist"
          aria-label="Étapes du Studio"
          className="grid grid-cols-3 rounded-[9px] bg-fill p-0.5"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`studio-tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              aria-controls={`studio-panel-${t.id}`}
              onClick={() => setMobileTab(t.id)}
              className={cn(
                "relative flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-[7px] text-13 accent-transition",
                tab === t.id
                  ? "bg-surface font-semibold text-foreground shadow-[0_1px_3px_rgba(0,0,0,0.12)] dark:bg-surface-3"
                  : "font-medium text-muted-foreground",
              )}
            >
              {t.label}
              {t.id === "results" && badge ? (
                <span className="size-2 rounded-full bg-label" aria-label="nouvelle génération" />
              ) : null}
            </button>
          ))}
        </div>
      </div>
      {panels.map((panel) => (
        <section
          key={panel.id}
          id={`studio-panel-${panel.dom}`}
          role="tabpanel"
          aria-label={panel.label}
          className={cn("flex min-h-0 flex-col", tab !== panel.id && "hidden")}
        >
          <h2 className="sr-only">{panel.label}</h2>
          {panel.content}
        </section>
      ))}
    </div>
  );
}

/**
 * Mise en page du Studio (sections 13.1 et 13.2 V1, 5.8 V2, refonte R4). Ordinateur : panneaux
 * redimensionnables (`StudioPanels`). Téléphone et tablette : onglets. Le Studio ne s'affiche
 * qu'une fois la base prête, après l'hydratation : la requête média donne déjà la bonne valeur.
 */
export function StudioLayout(props: StudioLayoutProps) {
  const desktop = useMedia(DESKTOP_QUERY);
  return desktop ? <StudioPanels {...props} /> : <StudioTabs {...props} />;
}
