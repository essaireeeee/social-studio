"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { CalendarRuntime } from "@/components/calendar/CalendarRuntime";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { usePendingReminderCount } from "@/hooks/useCalendarData";
import { useMode, useModeSync } from "@/hooks/useMode";
import { useShellGestures } from "@/hooks/useShellGestures";
import { useShortcuts } from "@/hooks/useShortcuts";
import { useStudioStore } from "@/stores/studio.store";
import { CommandSearch } from "./CommandSearch";
import { EndSessionDialog } from "./EndSessionDialog";
import { LiveSessionDialog } from "./LiveSessionDialog";
import { ModeSwitcher } from "./ModeSwitcher";
import { NavigationBar } from "./NavigationBar";
import { PageTransition } from "./PageTransition";
import { Sidebar } from "./Sidebar";
import { TabBar } from "./TabBar";

/** Écrans où le mode change ce qui s'affiche : sélecteur en tête sur mobile et tablette. */
const MODE_SCREENS = new Set(["/", "/studio"]);

/**
 * Shell (section 5.5, refonte R2) : barre de navigation translucide, barre latérale repliable
 * en icônes dès 1024 px, tab bar sous 768 px, pastille Session Live dans la barre en LIVE SHOW,
 * palette de commandes. Raccourcis globaux : `Alt+L`, `Alt+D`, `Cmd/Ctrl+K`.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { mode, setMode } = useMode();
  const pathname = usePathname();
  useModeSync();
  useShortcuts(setMode);
  useShellGestures();
  const pendingReminders = usePendingReminderCount();
  // Brouillon du Studio relu une fois, après le montage (rendus serveur et client identiques).
  useEffect(() => {
    void useStudioStore.persist.rehydrate();
  }, []);

  return (
    <TooltipProvider delayDuration={300}>
      <a
        href="#contenu"
        className="fixed top-2 left-2 z-[60] -translate-y-20 rounded-md bg-label px-3 py-2 text-13 font-medium text-bg focus-visible:translate-y-0"
      >
        Aller au contenu
      </a>
      <Sidebar />
      <NavigationBar />
      <div className="min-h-dvh pt-[calc(2.75rem+env(safe-area-inset-top))] pb-[calc(49px+env(safe-area-inset-bottom))] motion-reduce:transition-none md:pb-0 lg:pt-[52px] lg:pl-[260px] lg:transition-[padding] lg:duration-200 lg:ease-linear lg:sidebar-collapsed:pl-12">
        <main id="contenu" tabIndex={-1} className="outline-none">
          {/* Dans `main` : tout le contenu de la page est dans un repère (axe, « region »). */}
          {MODE_SCREENS.has(pathname) ? (
            <div className="px-4 pt-3 sm:px-6 lg:hidden">
              <ModeSwitcher mode={mode} onChange={setMode} placement="screen" />
            </div>
          ) : null}
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
      <TabBar badges={{ calendar: pendingReminders }} />
      <CalendarRuntime />
      <CommandSearch mode={mode} onModeChange={setMode} />
      <LiveSessionDialog />
      <EndSessionDialog />
      <Toaster />
    </TooltipProvider>
  );
}
