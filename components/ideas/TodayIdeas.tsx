"use client";

import { Lightbulb } from "lucide-react";
import Link from "next/link";
import { DashboardBlock } from "@/components/dashboard/DashboardBlock";
import { useNow } from "@/hooks/useNow";
import { useSuggestions } from "@/hooks/useSuggestions";
import { todayKey } from "@/lib/calendar/time";
import { segmentLists } from "@/lib/suggestions/engine";
import { KIND_LABELS } from "@/lib/suggestions/labels";

/** Accueil : « 3 idées pour aujourd'hui » (section 9.6), recalculées à l'ouverture. */
export function TodayIdeas() {
  const view = useSuggestions();
  const now = useNow(60_000);
  if (!view || !now || !view.realData) return null;
  const today = segmentLists(
    view.suggestions,
    todayKey(now, view.settings.calendar.timeZone),
  ).today.slice(0, 3);
  return (
    <DashboardBlock title="3 idées pour aujourd'hui" href="/ideas" linkLabel="Toutes les idées">
      {today.length === 0 ? (
        <p className="text-13 text-muted-foreground">
          Rien à proposer aujourd&apos;hui : le rythme est tenu.
        </p>
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Idées du jour">
          {today.map((s) => (
            <li key={s.id}>
              <Link href="/ideas" className="flex gap-2 rounded-lg hover:bg-fill/60">
                <Lightbulb className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-xs text-muted-foreground">{KIND_LABELS[s.kind]}</span>
                  <span className="text-13 font-medium">{s.refined?.title ?? s.title}</span>
                  <span className="text-13 text-muted-foreground">{s.why}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashboardBlock>
  );
}
