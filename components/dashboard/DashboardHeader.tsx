import { PenLine } from "lucide-react";
import Link from "next/link";
import { LargeTitle } from "@/components/layout/ScreenTitle";
import { Button } from "@/components/ui/button";

const SHORTCUTS = [
  { href: "/studio?mode=live", label: "LIVE SHOW", dot: "bg-live" },
  { href: "/studio?mode=daily", label: "DAILY & MEDIA", dot: "bg-daily" },
] as const;

/**
 * En-tête de l'Accueil (section 16.2, resserré en R3) : titre, raccourcis vers le Studio de
 * chaque mode, puis l'action principale. Sur téléphone, l'action principale passe sous les
 * raccourcis, en pleine largeur : elle remplace le bouton flottant.
 */
export function DashboardHeader() {
  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex flex-col gap-1">
        <LargeTitle>Accueil</LargeTitle>
        <p className="text-subheadline text-muted-foreground">
          Bienvenue dans votre Social Studio.
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <nav aria-label="Ouvrir le Studio" className="grid grid-cols-2 gap-2 sm:flex">
          {SHORTCUTS.map((s) => (
            <Button key={s.href} asChild variant="secondary">
              <Link href={s.href}>
                <span className={`size-2 rounded-full ${s.dot}`} aria-hidden="true" />
                {s.label}
              </Link>
            </Button>
          ))}
        </nav>
        <Button asChild>
          <Link href="/studio">
            <PenLine aria-hidden="true" />
            Nouveau wording
          </Link>
        </Button>
      </div>
    </header>
  );
}
