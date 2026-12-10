import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { settingsCard } from "../SettingsScreen";

/** Bloc de la page Gestion des données : titre, explication, puis les contrôles. */
export function DataBlock({
  title,
  description,
  children,
}: {
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className={cn("flex flex-col gap-3 p-4", settingsCard)}>
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="text-13 text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}
