import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Puce de sélection (refonte R1). Choisie : inversée, texte clair sur fond sombre, sans couleur
 * d'accent (l'accent est réservé à l'action principale). `size="touch"` : 44 px de haut.
 */
export function chipClass({
  selected,
  size = "default",
}: {
  selected: boolean;
  size?: "default" | "touch";
}) {
  return cn(
    "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 font-medium whitespace-nowrap accent-transition focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[color-mix(in_srgb,var(--label)_18%,transparent)] disabled:cursor-not-allowed disabled:opacity-40",
    size === "touch" ? "h-11 text-[15px]" : "h-8 text-13 pointer-coarse:h-11",
    selected
      ? "bg-label text-bg"
      : "bg-fill text-label hover:bg-[color-mix(in_srgb,var(--fill)_100%,var(--label)_6%)] active:opacity-70",
  );
}

export function Chip({
  selected = false,
  size,
  className,
  ...props
}: ComponentProps<"button"> & { selected?: boolean; size?: "default" | "touch" }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(chipClass({ selected, size }), className)}
      {...props}
    />
  );
}
