"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { Toaster as Sonner } from "sonner";
import { useIsMobile } from "@/hooks/useMedia";

/**
 * Bannières (sonner, refonte R1). En haut sur téléphone, comme une notification iOS ; en bas
 * à droite sur ordinateur. Surface plate à bordure de 1 px, icône seulement pour un succès
 * ou une erreur. Se ferment seules (durées dans `stores/toast.store.ts`) ou d'un glissement.
 * Les déclencher avec `toast(message, tone, action?)`.
 */
export function Toaster() {
  const mobile = useIsMobile();
  return (
    <Sonner
      position={mobile ? "top-center" : "bottom-right"}
      mobileOffset={{ top: "calc(0.5rem + env(safe-area-inset-top))" }}
      visibleToasts={3}
      gap={8}
      containerAriaLabel="Notifications"
      icons={{
        success: <CircleCheck className="size-4 text-success" aria-hidden="true" />,
        error: <CircleAlert className="size-4 text-danger" aria-hidden="true" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-center gap-3 rounded-lg border border-separator bg-surface-float px-4 py-3 text-subheadline text-foreground shadow-float",
          content: "min-w-0 flex-1",
          icon: "shrink-0",
          actionButton:
            "shrink-0 cursor-pointer rounded-md px-2 py-1 font-medium text-foreground hover:bg-fill pointer-coarse:min-h-11",
        },
      }}
    />
  );
}
