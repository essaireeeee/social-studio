import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Carte de chiffre de l'Accueil (modèle `dashboard-01`, sans tendance) : un libellé, un compte
 * de la base, une ligne de détail. Toute la carte mène à l'écran concerné.
 */
export function StatCard({
  label,
  value,
  detail,
  href,
}: {
  label: string;
  /** `undefined` : chargement. */
  value: number | undefined;
  detail: ReactNode;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="flex min-w-0 flex-col gap-1 rounded-xl border border-separator bg-surface p-4 transition-colors hover:bg-fill/50 focus-visible:ring-3 focus-visible:ring-[color-mix(in_srgb,var(--label)_18%,transparent)] focus-visible:outline-none"
    >
      <span className="text-13 text-muted-foreground">{label}</span>
      {value === undefined ? (
        <span className="my-1 h-7 w-10 animate-skeleton rounded-md bg-fill" aria-hidden="true" />
      ) : (
        <span className="text-2xl font-semibold text-foreground lg:text-3xl">{value}</span>
      )}
      <span className="line-clamp-2 text-xs text-muted-foreground">{detail}</span>
    </Link>
  );
}
