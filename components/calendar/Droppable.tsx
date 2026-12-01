"use client";

import { useDroppable } from "@dnd-kit/core";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Cible de dépôt : un jour (`day:AAAA-MM-JJ`) ou un créneau (`slot:AAAA-MM-JJ:HH`). */
export function Droppable({
  id,
  className,
  children,
  ...props
}: ComponentProps<"div"> & { id: string }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={cn(className, isOver && "bg-accent/10")} {...props}>
      {children}
    </div>
  );
}

export type DropTarget = { day: string; hour?: number };

export function parseDropId(id: string): DropTarget | undefined {
  const day = /^day:(\d{4}-\d{2}-\d{2})$/.exec(id);
  if (day) return { day: day[1]! };
  const slot = /^slot:(\d{4}-\d{2}-\d{2}):(\d{1,2})$/.exec(id);
  if (slot) return { day: slot[1]!, hour: Number(slot[2]) };
  return undefined;
}
