"use client";

import * as ResizablePrimitive from "react-resizable-panels";
import { cn } from "@/lib/utils";

/**
 * Panneaux redimensionnables (shadcn/ui v4, `react-resizable-panels` 4, MIT). Utilisés par le
 * Studio sur ordinateur. Poignée = filet de 1 px, zone de saisie élargie à 9 px, focus gris.
 */
export function ResizablePanelGroup({ className, ...props }: ResizablePrimitive.GroupProps) {
  return (
    <ResizablePrimitive.Group
      data-slot="resizable-panel-group"
      className={cn("flex h-full w-full aria-[orientation=vertical]:flex-col", className)}
      {...props}
    />
  );
}

export function ResizablePanel(props: ResizablePrimitive.PanelProps) {
  return <ResizablePrimitive.Panel data-slot="resizable-panel" {...props} />;
}

export function ResizableHandle({ className, ...props }: ResizablePrimitive.SeparatorProps) {
  return (
    <ResizablePrimitive.Separator
      data-slot="resizable-handle"
      className={cn(
        "relative flex w-px shrink-0 items-center justify-center bg-separator outline-none after:absolute after:inset-y-0 after:left-1/2 after:w-[9px] after:-translate-x-1/2 hover:bg-label-2/40 focus-visible:bg-label-2 data-[separator=active]:bg-label-2",
        className,
      )}
      {...props}
    />
  );
}

export { usePanelRef, useDefaultLayout } from "react-resizable-panels";
