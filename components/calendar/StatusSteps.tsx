"use client";

import { STATUS_LABELS, STATUS_STEPS } from "@/lib/calendar/items";
import { cn } from "@/lib/utils";
import type { CalendarItemStatus } from "@/types/v2";

/** Contrôle à étapes (section 7.4) : Idée → Brouillon → Prêt → Publié. */
export function StatusSteps({
  value,
  onChange,
}: {
  value: CalendarItemStatus;
  onChange: (status: CalendarItemStatus) => void;
}) {
  const index = STATUS_STEPS.indexOf(value);
  return (
    <div role="group" aria-label="Statut" className="flex flex-col gap-1.5">
      <ol className="flex rounded-lg bg-fill p-0.5">
        {STATUS_STEPS.map((step, i) => (
          <li key={step} className="flex-1">
            <button
              type="button"
              aria-pressed={step === value}
              onClick={() => step !== value && onChange(step)}
              className={cn(
                "flex h-8 w-full cursor-pointer items-center justify-center rounded-md text-13 font-medium accent-transition pointer-coarse:h-10",
                step === value && "bg-surface shadow-sm dark:bg-surface-3",
                i < index
                  ? "text-foreground"
                  : step === value
                    ? "text-foreground"
                    : "text-muted-foreground",
              )}
            >
              {STATUS_LABELS[step]}
            </button>
          </li>
        ))}
      </ol>
      {index < 0 ? (
        <p className="text-footnote text-muted-foreground">
          Statut actuel :{" "}
          <strong className={value === "missed" ? "text-danger" : undefined}>
            {STATUS_LABELS[value]}
          </strong>
        </p>
      ) : null}
    </div>
  );
}
