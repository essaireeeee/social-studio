"use client";

import { useCallback, useEffect } from "react";
import { DESKTOP_QUERY, useMedia } from "@/hooks/useMedia";
import { SIDEBAR_STORAGE_KEY, writeStored } from "@/lib/shell/shortcuts";
import { useUiStore } from "@/stores/ui.store";

/**
 * Barre latérale repliable en icônes, état mémorisé dans localStorage (section 12.1). L'attribut
 * `data-sidebar` posé avant l'affichage règle la largeur sans saut de mise en page.
 */
export function useSidebar() {
  const collapsed = useUiStore((state) => state.sidebarCollapsed);

  useEffect(() => {
    useUiStore
      .getState()
      .setSidebarCollapsed(document.documentElement.dataset.sidebar === "collapsed");
  }, []);

  const setCollapsed = useCallback((next: boolean) => {
    useUiStore.getState().setSidebarCollapsed(next);
    if (next) document.documentElement.dataset.sidebar = "collapsed";
    else delete document.documentElement.dataset.sidebar;
    writeStored(SIDEBAR_STORAGE_KEY, next ? "collapsed" : "expanded");
  }, []);

  return { collapsed, setCollapsed, toggle: () => setCollapsed(!collapsed) };
}

/** Vrai quand la barre latérale est réduite à ses icônes (repliée, écran de 1024 px et plus). */
export function useIconSidebar(): boolean {
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const desktop = useMedia(DESKTOP_QUERY);
  return collapsed && desktop;
}
