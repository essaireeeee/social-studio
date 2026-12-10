"use client";

import { Badge } from "@/components/ui/badge";
import { useNow } from "@/hooks/useNow";
import { formatDate, isStale } from "@/lib/format";

/**
 * « Mise à jour le … », et « À vérifier » au-delà de 90 jours (section 15.1). En liste
 * (`compact`), la date reste visible à droite de la ligne, le badge en dessous.
 */
export function UpdatedNote({ at, compact = false }: { at: string; compact?: boolean }) {
  const now = useNow(60_000);
  const stale = now ? isStale(at, now) : false;
  if (compact)
    return (
      <span className="flex shrink-0 flex-col items-end gap-0.5 text-xs text-muted-foreground tabular-nums">
        <span>
          <span className="sr-only">Mise à jour le </span>
          {formatDate(at)}
        </span>
        {stale ? <Badge variant="warning">À vérifier</Badge> : null}
      </span>
    );
  return (
    <p className="flex items-center gap-2 text-xs text-muted-foreground">
      Mise à jour le {formatDate(at)}
      {stale ? <Badge variant="warning">À vérifier</Badge> : null}
    </p>
  );
}
