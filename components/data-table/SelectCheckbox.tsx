import type { ChangeEvent } from "react";

interface SelectCheckboxProps {
  label: string;
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}

/**
 * Case de sélection d'une ligne ou de toute la table. Case native (Maj+clic transmis à la
 * table), couleur neutre, état « partiel » posé par la propriété DOM `indeterminate`.
 */
export function SelectCheckbox({
  label,
  checked,
  indeterminate = false,
  disabled,
  onChange,
}: SelectCheckboxProps) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      disabled={disabled}
      ref={(el) => {
        if (el) el.indeterminate = indeterminate && !checked;
      }}
      onChange={onChange}
      className="size-4 cursor-pointer align-middle accent-[var(--label)] disabled:cursor-not-allowed pointer-coarse:size-5"
    />
  );
}
