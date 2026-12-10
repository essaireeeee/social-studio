"use client";

import { CalendarDays } from "lucide-react";
import dynamic from "next/dynamic";
import { type ComponentProps, type Ref, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { dateOfInput, inputOfDate } from "@/lib/date-input";
import { cn } from "@/lib/utils";

// Hors du bundle initial : le calendrier n'est chargé qu'à la première ouverture.
const Calendar = dynamic(() => import("@/components/ui/calendar").then((m) => m.Calendar), {
  ssr: false,
  loading: () => <div className="h-72 w-64" />,
});

/** Écrit la valeur comme une saisie : le `onChange` de React part, contrôlé ou non. */
function commitValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

type DateFieldProps = Omit<ComponentProps<"input">, "type"> & { ref?: Ref<HTMLInputElement> };

/**
 * Champ de date (refonte R6). Le champ natif `AAAA-MM-JJ` reste la source de la valeur :
 * saisie au clavier, libellé, `onChange` et tests inchangés. Sur ordinateur, son icône est
 * remplacée par un bouton qui ouvre un calendrier en français (`ui/calendar`) ; sur écran
 * tactile, le sélecteur du système reste celui qui s'ouvre. Même API qu'`Input`.
 */
export function DateField({ className, ref, disabled, min, max, ...props }: DateFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Date | undefined>();
  const first = dateOfInput(min === undefined ? undefined : String(min));
  const last = dateOfInput(max === undefined ? undefined : String(max));
  const bounds = [first && { before: first }, last && { after: last }].filter(
    (bound) => bound !== undefined,
  );

  const setRefs = (node: HTMLInputElement | null) => {
    inputRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

  const onOpenChange = (next: boolean) => {
    if (next) setSelected(dateOfInput(inputRef.current?.value));
    setOpen(next);
  };

  const pick = (date: Date | undefined) => {
    if (!date || !inputRef.current) return;
    commitValue(inputRef.current, inputOfDate(date));
    setOpen(false);
  };

  return (
    <div className="relative min-w-0">
      <Input
        ref={setRefs}
        type="date"
        disabled={disabled}
        min={min}
        max={max}
        className={cn(
          "pointer-fine:pr-9 pointer-fine:[&::-webkit-calendar-picker-indicator]:hidden",
          className,
        )}
        {...props}
      />
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger
          type="button"
          disabled={disabled}
          aria-label="Ouvrir le calendrier"
          className="absolute top-1/2 right-1 inline-flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground accent-transition hover:bg-fill hover:text-label focus-visible:ring-3 focus-visible:ring-[color-mix(in_srgb,var(--label)_18%,transparent)] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 pointer-coarse:hidden"
        >
          <CalendarDays className="size-4" aria-hidden="true" />
        </PopoverTrigger>
        <PopoverContent align="end" className="w-auto p-0">
          <Calendar
            mode="single"
            required
            selected={selected}
            defaultMonth={selected}
            disabled={bounds}
            onSelect={pick}
            autoFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

/** `Input` qui passe par `DateField` quand `type="date"`, pour les formulaires génériques. */
export function TypedInput({ type, ...props }: ComponentProps<"input">) {
  return type === "date" ? <DateField {...props} /> : <Input type={type} {...props} />;
}
