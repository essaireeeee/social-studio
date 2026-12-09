"use client";

import Link from "next/link";
import { useAiOverview } from "@/hooks/useAiOverview";
import { useLiveSession } from "@/hooks/useLiveSession";
import { useNow } from "@/hooks/useNow";
import { eventLabelOf } from "@/lib/generation/native/context";
import { syncLabel } from "@/lib/shell/sync-label";
import { useDataStore } from "@/stores/data.store";
import { DashboardBlock } from "./DashboardBlock";

/** État de l'outil (section 16.2) : Session Live, moteur IA, sauvegarde du fichier local. */
export function StatusBlock() {
  const session = useLiveSession();
  const { indicator } = useAiOverview();
  const sync = useDataStore((s) => s.fileSync);
  const now = useNow();
  const backup = syncLabel(sync, now);

  return (
    <DashboardBlock title="État">
      <dl className="grid grid-cols-[7rem_1fr] gap-y-1.5 text-13">
        <dt className="text-muted-foreground">Session Live</dt>
        <dd>{session ? eventLabelOf(session.eventName, session.eventNumber) : "Aucune"}</dd>
        <dt className="text-muted-foreground">Moteur IA</dt>
        <dd>
          <Link href="/settings/ai" className="hover:underline">
            {indicator.text}
          </Link>
        </dd>
        <dt className="text-muted-foreground">Sauvegarde</dt>
        <dd className={backup.tone === "danger" ? "text-danger" : undefined}>{backup.text}</dd>
      </dl>
    </DashboardBlock>
  );
}
