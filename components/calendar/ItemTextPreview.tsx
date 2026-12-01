"use client";

import { InstagramPreview } from "@/components/preview/InstagramPreview";
import { usePreviewTheme } from "@/components/preview/usePreviewTheme";
import { badgeLabel } from "@/components/french/FrenchBadge";
import { Badge } from "@/components/ui/badge";
import { useFrenchContext } from "@/hooks/useFrenchContext";
import { checkLocal } from "@/lib/french/engine";
import type { Settings } from "@/types/domain";
import type { CalendarItem } from "@/types/v2";

/** Texte du post : aperçu Instagram en miniature et badge de l'Atelier Français (section 7.4). */
export function ItemTextPreview({ item, settings }: { item: CalendarItem; settings: Settings }) {
  const [theme] = usePreviewTheme();
  const context = useFrenchContext();
  const text = item.finalText?.trim();
  if (!text) {
    return (
      <p className="rounded-lg bg-surface-2 p-3 text-subheadline text-muted-foreground">
        Pas encore de texte. « Ouvrir dans le Studio » pour le rédiger.
      </p>
    );
  }
  const label = context
    ? badgeLabel(checkLocal(text, { ...context, mode: item.mode, categoryId: item.categoryId }))
    : undefined;
  return (
    <div className="flex flex-col gap-2">
      {label ? (
        <Badge
          variant={label.tone === "ok" ? "success" : label.tone === "check" ? "warning" : "danger"}
          className="self-start"
          data-testid="item-french-badge"
        >
          {label.text}
        </Badge>
      ) : null}
      <div
        data-preview-theme={theme}
        className="w-full max-w-[300px] self-center overflow-hidden rounded-xl border border-separator"
        aria-label="Aperçu Instagram"
        role="img"
      >
        <InstagramPreview
          text={text}
          accountName={settings.accountName}
          limit={settings.igTruncation}
          visibleOnly={false}
          video={item.format === "reel" || item.format === "video"}
        />
      </div>
      <p className="text-center text-caption text-muted-foreground">
        Simulation éditoriale : le rendu réel varie selon l&apos;appareil et l&apos;application
      </p>
    </div>
  );
}
