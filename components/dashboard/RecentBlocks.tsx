import { GenerationStatusBadge } from "@/components/history/GenerationStatusBadge";
import { getCategory } from "@/lib/categories/registry";
import type { DashboardStats } from "@/lib/dashboard/stats";
import { formatDate } from "@/lib/format";
import { finalTextOf } from "@/lib/history/history";
import { DashboardBlock } from "./DashboardBlock";

const excerpt = (text: string) => text.replace(/\s+/g, " ").trim();
const skeleton = <div className="h-24 animate-skeleton rounded-lg bg-fill" />;

/** Cinq dernières générations et cinq derniers wordings (section 16.2). */
export function RecentBlocks({ stats }: { stats: DashboardStats | null }) {
  return (
    <>
      <DashboardBlock title="Dernières générations" href="/history" linkLabel="Historique">
        {!stats ? (
          skeleton
        ) : stats.lastGenerations.length === 0 ? (
          <p className="text-13 text-muted-foreground">Aucune génération pour l&apos;instant.</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {stats.lastGenerations.map((g) => (
              <li key={g.id} className="flex min-w-0 flex-col gap-0.5">
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  <GenerationStatusBadge status={g.status} />
                  {getCategory(g.brief.categoryId)?.label}
                </span>
                <span className="truncate text-13">{excerpt(finalTextOf(g))}</span>
              </li>
            ))}
          </ul>
        )}
      </DashboardBlock>

      <DashboardBlock
        title="Derniers wordings enregistrés"
        href="/library"
        linkLabel="Bibliothèque"
      >
        {!stats ? (
          skeleton
        ) : stats.lastWordings.length === 0 ? (
          <p className="text-13 text-muted-foreground">La bibliothèque est vide.</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {stats.lastWordings.map((w) => (
              <li key={w.id} className="flex min-w-0 flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">
                  {getCategory(w.categoryId)?.label} · {formatDate(w.createdAt)}
                  {w.isDemo ? " · exemple fictif" : ""}
                </span>
                <span className="truncate text-13">{excerpt(w.text)}</span>
              </li>
            ))}
          </ul>
        )}
      </DashboardBlock>
    </>
  );
}
