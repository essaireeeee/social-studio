import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Bloc de l'Accueil (refonte R3, carte shadcn) : surface plate, bordure de 1 px, titre en
 * texte courant, lien vers l'écran complet. `actions` : commandes du bloc, à droite du titre.
 */
export function DashboardBlock({
  title,
  href,
  linkLabel,
  actions,
  className,
  children,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-xl border border-separator bg-surface p-4",
        className,
      )}
    >
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="text-13 font-semibold text-foreground">{title}</h2>
        <div className="flex items-center gap-3">
          {actions}
          {href ? (
            <Link
              href={href}
              className="text-xs text-muted-foreground hover:text-foreground hover:underline"
            >
              {linkLabel ?? "Tout voir"}
            </Link>
          ) : null}
        </div>
      </div>
      {children}
    </section>
  );
}
