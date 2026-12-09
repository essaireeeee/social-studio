import Link from "next/link";
import { DashboardBlock } from "@/components/dashboard/DashboardBlock";
import { KIND_LABELS } from "@/lib/suggestions/labels";
import type { Suggestion } from "@/types/v2";

/**
 * Accueil : « 3 idées pour aujourd'hui » (section 9.6). La liste du jour vient de
 * `segmentLists`, calculée une fois par l'Accueil ; le bloc n'existe qu'avec des données réelles.
 */
export function TodayIdeas({ ideas }: { ideas: readonly Suggestion[] }) {
  return (
    <DashboardBlock title="3 idées pour aujourd'hui" href="/ideas" linkLabel="Toutes les idées">
      {ideas.length === 0 ? (
        <p className="text-13 text-muted-foreground">
          Rien à proposer aujourd&apos;hui : le rythme est tenu.
        </p>
      ) : (
        <ul className="-mx-2 flex flex-col" aria-label="Idées du jour">
          {ideas.map((s) => (
            <li key={s.id}>
              <Link
                href="/ideas"
                className="flex min-w-0 flex-col gap-0.5 rounded-md px-2 py-1.5 hover:bg-fill/60"
              >
                <span className="text-xs text-muted-foreground">{KIND_LABELS[s.kind]}</span>
                <span className="text-13 font-medium">{s.refined?.title ?? s.title}</span>
                <span className="line-clamp-2 text-13 text-muted-foreground">{s.why}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashboardBlock>
  );
}
