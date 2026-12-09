"use client";

import { ChevronLeft, PanelLeft, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Kbd } from "@/components/ui/kbd";
import { DESKTOP_QUERY, useIsMobile, useMedia } from "@/hooks/useMedia";
import { useMode } from "@/hooks/useMode";
import { useSidebar } from "@/hooks/useSidebar";
import { parentOf, screenTitle } from "@/lib/shell/navigation";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui.store";
import { LiveSessionPill } from "./LiveSessionPill";
import { MoreMenu } from "./MoreMenu";
import { ThemeToggle } from "./ThemeToggle";

/** Icône ronde teintée sur téléphone et tablette (iOS), carré neutre sur ordinateur. */
const iconButton =
  "flex size-9 cursor-pointer items-center justify-center rounded-full text-accent-text hover:bg-fill active:opacity-60 pointer-coarse:size-11 lg:size-8 lg:rounded-md lg:text-muted-foreground lg:hover:text-foreground";

/**
 * Barre de navigation (section 5.5, refonte R2) : fixe, translucide.
 * Téléphone et tablette : retour « ‹ Parent » à gauche, petit titre centré quand le grand
 * titre de l'écran a défilé. Ordinateur : bouton de la barre latérale, puis fil d'Ariane
 * (« Paramètres / Préférences »). À droite : Session Live (LIVE SHOW), recherche, thème ;
 * menu « ⋯ » sur téléphone.
 */
export function NavigationBar() {
  const pathname = usePathname();
  const mobile = useIsMobile();
  const desktop = useMedia(DESKTOP_QUERY);
  const { mode } = useMode();
  const back = parentOf(pathname, mobile);
  const largeTitle = useUiStore((s) => s.largeTitleVisible);
  const overlayOpen = useUiStore((s) => s.mobileNavOpen);
  const { collapsed, toggle } = useSidebar();
  const title = screenTitle(pathname);

  // Ordinateur : la barre se replie en icônes. Tablette : elle s'ouvre par-dessus le contenu.
  const toggleSidebar = () => (desktop ? toggle() : useUiStore.getState().setMobileNavOpen(true));
  const toggleLabel = desktop
    ? collapsed
      ? "Déplier la barre latérale"
      : "Replier la barre latérale"
    : "Afficher la barre latérale";

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b-[0.5px] border-separator bar-material pt-safe motion-reduce:transition-none lg:left-[260px] lg:border-b lg:transition-[left] lg:duration-200 lg:ease-linear lg:sidebar-collapsed:left-12">
      <div className="relative flex h-11 items-center gap-1 px-2 lg:h-[52px] lg:gap-2 lg:px-4">
        <button
          type="button"
          onClick={toggleSidebar}
          className={cn(iconButton, "hidden md:flex")}
          aria-controls="app-sidebar"
          aria-expanded={desktop ? !collapsed : overlayOpen}
          aria-label={toggleLabel}
        >
          <PanelLeft className="size-5 lg:size-4" aria-hidden="true" />
        </button>
        <span aria-hidden="true" className="hidden h-4 w-px bg-separator lg:block" />
        {back ? (
          <>
            <Link
              href={back.href}
              className={cn(
                "flex h-11 min-w-0 items-center gap-0.5 rounded-md pr-2 text-body text-accent-text hover:opacity-70",
                "lg:h-8 lg:pr-0 lg:text-13 lg:text-muted-foreground lg:hover:text-foreground lg:hover:opacity-100",
                // Petit titre visible sur iPhone : le libellé s'arrête avant lui (tronqué), comme iOS.
                !largeTitle && "max-w-[calc(26%-12px)] md:max-w-none",
              )}
            >
              <ChevronLeft
                className="size-6 shrink-0 lg:hidden"
                strokeWidth={2.25}
                aria-hidden="true"
              />
              <span className="truncate">{back.label}</span>
            </Link>
            <span aria-hidden="true" className="hidden text-13 text-label-3 lg:inline">
              /
            </span>
          </>
        ) : null}

        <p
          className={cn(
            "pointer-events-none absolute left-1/2 max-w-[44%] -translate-x-1/2 truncate text-[17px] font-semibold text-foreground transition-opacity duration-200",
            "lg:static lg:max-w-none lg:translate-x-0 lg:text-13 lg:font-medium lg:opacity-100",
            largeTitle ? "opacity-0" : "opacity-100",
          )}
          aria-hidden={largeTitle}
        >
          {title}
        </p>

        <div className="ml-auto flex min-w-0 items-center gap-1 lg:gap-2">
          {mode === "live" ? <LiveSessionPill /> : null}
          <button
            type="button"
            onClick={() => useUiStore.getState().setCommandOpen(true)}
            aria-keyshortcuts="Control+K Meta+K"
            className="hidden h-8 cursor-pointer items-center gap-2 rounded-md border border-separator bg-surface px-2.5 text-13 text-muted-foreground hover:bg-fill hover:text-foreground md:flex lg:min-w-52"
          >
            <Search className="size-4" aria-hidden="true" />
            <span>Rechercher</span>
            <Kbd className="ml-auto hidden lg:inline-flex">Ctrl K</Kbd>
          </button>
          <ThemeToggle className="lg:size-8 lg:rounded-md lg:text-muted-foreground lg:hover:text-foreground" />
          <span className="md:hidden">
            <MoreMenu />
          </span>
        </div>
      </div>
    </header>
  );
}
