import { Plus } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const fabClass =
  "fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 flex size-14 cursor-pointer items-center justify-center rounded-full bg-accent text-accent-foreground shadow-float accent-transition active:scale-95 md:hidden";

/**
 * Bouton d'action flottant (section 5.5) : rond de 56 px, en bas à droite, au-dessus de la
 * tab bar. Mobile uniquement, et seulement là où l'écran n'a pas d'autre action principale
 * visible sur téléphone (Bibliothèque, Calendrier, Campagnes ; retiré de l'Accueil en R3). Un lien
 * (`href`) ou une action (`onClick`).
 */
export function Fab({
  href,
  onClick,
  label,
  className,
}: {
  label: string;
  className?: string;
} & ({ href: string; onClick?: never } | { onClick: () => void; href?: never })) {
  const icon = <Plus className="size-6" strokeWidth={2.25} aria-hidden="true" />;
  if (href !== undefined) {
    return (
      <Link href={href} aria-label={label} className={cn(fabClass, className)}>
        {icon}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} aria-label={label} className={cn(fabClass, className)}>
      {icon}
    </button>
  );
}
