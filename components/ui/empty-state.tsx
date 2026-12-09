import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * État vide (modèle `empty` de shadcn/ui, refonte R1) : petite icône dans un carré neutre,
 * titre court, une phrase, un bouton.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-2 px-6 py-12 text-center", className)}>
      <span
        aria-hidden="true"
        className="mb-1 flex size-10 items-center justify-center rounded-md bg-fill text-muted-foreground"
      >
        <Icon className="size-5" strokeWidth={1.75} />
      </span>
      <h2 className="text-headline text-foreground">{title}</h2>
      <p className="max-w-sm text-subheadline text-muted-foreground">{description}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
