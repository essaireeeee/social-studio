"use client";

import { Eye, HelpCircle, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  useDefaultLayout,
  usePanelRef,
} from "@/components/ui/resizable";
import { Tooltip } from "@/components/ui/tooltip";
import { useMedia } from "@/hooks/useMedia";
import { useStudioStore } from "@/stores/studio.store";

/** À partir de 1 280 px, l'aperçu devient le troisième panneau. */
export const WIDE_QUERY = "(min-width: 1280px)";

/** localStorage protégé : navigation privée ou stockage bloqué ne cassent pas la mise en page. */
const layoutStorage = {
  getItem: (key: string) => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: string) => {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Largeurs non mémorisées : sans conséquence.
    }
  },
};

function ColumnHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="sticky top-0 z-20 flex h-11 shrink-0 items-center justify-between gap-2 border-b border-separator bg-surface px-4">
      <h2 className="text-13 font-semibold text-foreground">{title}</h2>
      {children ? <div className="flex items-center gap-1">{children}</div> : null}
    </div>
  );
}

function IconButton({
  label,
  onClick,
  children,
  controls,
  expanded,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  controls?: string;
  expanded?: boolean;
}) {
  return (
    <Tooltip content={label} side="bottom">
      <button
        type="button"
        aria-label={label}
        aria-controls={controls}
        aria-expanded={expanded}
        onClick={onClick}
        className="flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-fill hover:text-foreground focus-visible:ring-3 focus-visible:ring-[color-mix(in_srgb,var(--label)_18%,transparent)] focus-visible:outline-none [&_svg]:size-4"
      >
        {children}
      </button>
    </Tooltip>
  );
}

const section = "flex h-full min-h-0 flex-col overflow-y-auto";

/**
 * Studio sur ordinateur (refonte R4) : panneaux redimensionnables séparés par un filet, largeurs
 * mémorisées. Brief repliable. Dès 1 280 px, trois panneaux ; entre 1 024 et 1 279 px, l'aperçu
 * s'ouvre par-dessus le Wording Studio.
 */
export function StudioPanels({
  brief,
  wording,
  preview,
  onHelp,
}: {
  brief: ReactNode;
  wording: ReactNode;
  preview: ReactNode;
  onHelp: () => void;
}) {
  const wide = useMedia(WIDE_QUERY);
  const panelOpen = useStudioStore((s) => s.previewPanelOpen);
  const { setPreviewPanelOpen } = useStudioStore.getState();
  const layout = useDefaultLayout({
    id: wide ? "hex-studio-panels-3" : "hex-studio-panels-2",
    storage: layoutStorage,
    onlySaveAfterUserInteractions: true,
  });
  const briefRef = usePanelRef();
  const [collapsed, setCollapsed] = useState(() => layout.defaultLayout?.brief === 0);

  const previewSection = (floating: boolean) => (
    <section
      id="studio-panel-preview"
      aria-label="Aperçu"
      className={
        floating
          ? `${section} fixed top-[calc(52px+0.75rem)] right-3 bottom-3 z-30 w-[380px] rounded-xl border border-separator bg-surface shadow-float`
          : section
      }
    >
      <ColumnHeader title="Aperçu">
        {floating ? (
          <IconButton
            label="Fermer l'aperçu"
            controls="studio-panel-preview"
            onClick={() => setPreviewPanelOpen(false)}
          >
            <X aria-hidden="true" />
          </IconButton>
        ) : null}
      </ColumnHeader>
      {preview}
    </section>
  );

  return (
    <div className="flex h-[calc(100dvh-52px)] flex-col p-3">
      <ResizablePanelGroup
        key={wide ? "wide" : "narrow"}
        defaultLayout={layout.defaultLayout}
        onLayoutChanged={layout.onLayoutChanged}
        className="overflow-hidden rounded-xl border border-separator bg-surface"
      >
        <ResizablePanel
          id="brief"
          panelRef={briefRef}
          collapsible
          collapsedSize="0%"
          minSize="280px"
          defaultSize={wide ? "30%" : "42%"}
          onResize={(size) => setCollapsed(size.asPercentage === 0)}
        >
          <section id="studio-panel-brief" aria-label="Brief" className={section}>
            <ColumnHeader title="Brief">
              <IconButton
                label="Replier le brief"
                controls="studio-panel-brief"
                expanded
                onClick={() => briefRef.current?.collapse()}
              >
                <PanelLeftClose aria-hidden="true" />
              </IconButton>
            </ColumnHeader>
            {brief}
          </section>
        </ResizablePanel>
        <ResizableHandle aria-label="Largeur du brief" />
        <ResizablePanel id="wording" minSize="360px" defaultSize={wide ? "42%" : "58%"}>
          <section id="studio-panel-results" aria-label="Wording Studio" className={section}>
            <ColumnHeader title="Wording Studio">
              {collapsed ? (
                <IconButton
                  label="Déplier le brief"
                  controls="studio-panel-brief"
                  expanded={false}
                  onClick={() => briefRef.current?.expand()}
                >
                  <PanelLeftOpen aria-hidden="true" />
                </IconButton>
              ) : null}
              {wide ? null : (
                <button
                  type="button"
                  aria-expanded={panelOpen}
                  aria-controls="studio-panel-preview"
                  onClick={() => setPreviewPanelOpen(!panelOpen)}
                  className="flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs text-muted-foreground hover:bg-fill hover:text-foreground"
                >
                  <Eye className="size-3.5" aria-hidden="true" />
                  {panelOpen ? "Masquer l'aperçu" : "Aperçu"}
                </button>
              )}
              <IconButton label="Raccourcis clavier" onClick={onHelp}>
                <HelpCircle aria-hidden="true" />
              </IconButton>
            </ColumnHeader>
            {wording}
          </section>
        </ResizablePanel>
        {wide ? (
          <>
            <ResizableHandle aria-label="Largeur de l'aperçu" />
            <ResizablePanel id="preview" minSize="300px" defaultSize="28%">
              {previewSection(false)}
            </ResizablePanel>
          </>
        ) : null}
      </ResizablePanelGroup>
      {!wide && panelOpen ? previewSection(true) : null}
    </div>
  );
}
