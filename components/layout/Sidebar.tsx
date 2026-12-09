"use client";

import Link from "next/link";
import { useMode } from "@/hooks/useMode";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui.store";
import { Logo } from "./Logo";
import { ModeSwitcher } from "./ModeSwitcher";
import { SidebarNav } from "./SidebarNav";
import { StatusFooter } from "./StatusFooter";

/**
 * Barre latérale (refonte R2, modèle `sidebar-07` de shadcn/ui). Dès 1024 px : fixe, 260 px,
 * repliable en colonne d'icônes de 48 px (état mémorisé, posé avant l'affichage par
 * `data-sidebar`). Entre 768 et 1023 px : ouverte par-dessus le contenu depuis la barre de
 * navigation. Sous 768 px, la tab bar la remplace.
 */
export function Sidebar() {
  const { mode, setMode } = useMode();
  const overlay = useUiStore((s) => s.mobileNavOpen);
  const close = () => useUiStore.getState().setMobileNavOpen(false);

  return (
    <>
      {overlay ? (
        <div
          className="fixed inset-0 z-40 hidden bg-[var(--overlay)] md:block lg:hidden"
          onClick={close}
          aria-hidden="true"
        />
      ) : null}
      <aside
        id="app-sidebar"
        aria-label="Barre latérale"
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-[260px] flex-col overflow-hidden border-r border-sidebar-border bg-sidebar pt-safe text-sidebar-foreground",
          overlay ? "hidden shadow-float md:flex" : "hidden",
          "motion-reduce:transition-none lg:z-30 lg:flex lg:shadow-none lg:transition-[width] lg:duration-200 lg:ease-linear lg:sidebar-collapsed:w-12",
        )}
      >
        <div className="flex flex-col gap-2 p-2">
          <Link
            href="/"
            onClick={close}
            className="flex h-8 items-center rounded-md px-2 hover:bg-sidebar-accent lg:sidebar-collapsed:px-1"
            aria-label="HEXAGONE MMA Social Studio : accueil"
          >
            <Logo collapsible />
          </Link>
          <ModeSwitcher mode={mode} onChange={setMode} placement="sidebar" />
        </div>
        <nav
          aria-label="Navigation principale"
          className="flex-1 overflow-x-hidden overflow-y-auto border-t border-sidebar-border p-2"
        >
          <SidebarNav onNavigate={close} />
        </nav>
        <StatusFooter />
      </aside>
    </>
  );
}
