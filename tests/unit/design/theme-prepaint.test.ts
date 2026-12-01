// @vitest-environment jsdom
/**
 * Thème sans flash (section 10.1) : le script d'en-tête, exécuté avant le premier rendu,
 * pose `data-theme`, `color-scheme` et la couleur de barre d'état depuis le choix enregistré
 * ou le réglage du système. Il ne lève jamais, même sans stockage.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_COLORS, THEME_STORAGE_KEY } from "@/lib/design/theme";
import { PREPAINT_SCRIPT } from "@/lib/shell/shortcuts";

function run(prefersDark: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: prefersDark }) as typeof window.matchMedia;
  new Function(PREPAINT_SCRIPT)();
  const html = document.documentElement;
  return {
    theme: html.getAttribute("data-theme"),
    scheme: html.style.colorScheme,
    meta: document.querySelector('meta[name="theme-color"]')?.getAttribute("content"),
  };
}

beforeEach(() => {
  document.head.innerHTML = '<meta name="theme-color" content="#000000">';
  document.documentElement.removeAttribute("data-theme");
  localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("script d'en-tête : thème posé avant l'affichage", () => {
  it("choix Nuit enregistré, système en clair : nuit", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    expect(run(false)).toEqual({ theme: "dark", scheme: "dark", meta: THEME_COLORS.dark });
  });

  it("choix Jour enregistré, système en sombre : jour", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    expect(run(true)).toEqual({ theme: "light", scheme: "light", meta: THEME_COLORS.light });
  });

  it("Automatique (rien ou « system ») : suit le système", () => {
    expect(run(true).theme).toBe("dark");
    localStorage.setItem(THEME_STORAGE_KEY, "system");
    expect(run(false).theme).toBe("light");
  });

  it("stockage inaccessible : aucune erreur, le rendu continue", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(() => run(true)).not.toThrow();
  });
});
