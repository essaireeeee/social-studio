import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Bouton (refonte R1, sobriété). `default` : remplissage d'accent, réservé à l'action principale
 * de l'écran. `secondary` : contour neutre, pour toutes les autres actions. `tinted` et `ghost` :
 * fond gris ou transparent, texte neutre. `plain` : lien souligné au survol. `destructive` :
 * rouge plein (`bg-danger-fill`). Cible tactile de 44 px sur écran tactile (`pointer-coarse`).
 */
export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap select-none accent-transition pointer-coarse:min-h-11 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[color-mix(in_srgb,var(--label)_18%,transparent)] disabled:pointer-events-none disabled:opacity-40 aria-busy:cursor-progress [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-accent text-accent-foreground hover:brightness-110 active:brightness-95",
        secondary:
          "border border-separator bg-surface text-label hover:bg-fill active:bg-[color-mix(in_srgb,var(--fill)_100%,var(--label)_6%)]",
        tinted: "bg-fill text-label hover:bg-[color-mix(in_srgb,var(--fill)_100%,var(--label)_6%)]",
        ghost: "text-label hover:bg-fill active:opacity-70",
        plain: "text-label underline-offset-4 hover:underline active:opacity-70",
        destructive: "bg-danger-fill text-on-fill hover:brightness-110 active:brightness-95",
      },
      size: {
        sm: "h-8 px-3 text-13",
        default: "h-9 px-3.5 text-sm",
        touch: "h-11 px-4 text-[17px] lg:text-[15px]",
        lg: "h-[52px] w-full px-5 text-[17px]",
        icon: "size-9 pointer-coarse:min-w-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Affiche un indicateur de chargement et désactive le bouton. */
  loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot.Root : "button";
  return (
    <Component
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {/* Le Slot exige un seul enfant : pas d'indicateur de chargement en `asChild`. */}
      {asChild ? (
        children
      ) : (
        <>
          {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {children}
        </>
      )}
    </Component>
  );
}
