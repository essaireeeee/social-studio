import type { DashboardStats } from "@/lib/dashboard/stats";
import { cn } from "@/lib/utils";
import { DashboardBlock } from "./DashboardBlock";

/**
 * Références de style et répartition LIVE / DAILY des publications réelles (section 16.2).
 * La répartition est une barre segmentée fine (8 px, sans texte, 2 px d'écart entre les parts) :
 * les comptes sont écrits à côté, chacun avec la pastille de sa série.
 */
export function ReferencesBlock({ stats }: { stats: DashboardStats | null }) {
  const { live, daily } = stats?.split ?? { live: 0, daily: 0 };
  const total = live + daily;
  return (
    <DashboardBlock title="Références de style" href="/editorial" linkLabel="ADN éditorial">
      {stats ? (
        <>
          <p className="text-13" data-testid="reference-counts">
            <strong className="text-lg font-semibold">{stats.references.real}</strong> réelles ·{" "}
            <span className="text-muted-foreground">
              {stats.references.demo} fictives (exclues)
            </span>
          </p>
          <div className="flex flex-col gap-1.5">
            <div
              className={cn("flex h-2 gap-0.5", total === 0 && "rounded-full bg-fill")}
              role="img"
              aria-label={`Publications réelles : ${live} LIVE SHOW, ${daily} DAILY & MEDIA`}
            >
              {total > 0 ? (
                <>
                  {live > 0 ? (
                    <span className="rounded-full bg-chart-1" style={{ flexGrow: live }} />
                  ) : null}
                  {daily > 0 ? (
                    <span className="rounded-full bg-chart-2" style={{ flexGrow: daily }} />
                  ) : null}
                </>
              ) : null}
            </div>
            <p className="flex justify-between text-xs text-muted-foreground" aria-hidden="true">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-[2px] bg-chart-1" />
                LIVE {live}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-[2px] bg-chart-2" />
                DAILY {daily}
              </span>
            </p>
          </div>
        </>
      ) : (
        <div className="h-16 animate-skeleton rounded-lg bg-fill" />
      )}
    </DashboardBlock>
  );
}
