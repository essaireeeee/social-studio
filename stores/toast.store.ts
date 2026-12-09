import { toast as sonner } from "sonner";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export type ToastTone = "neutral" | "success" | "danger";

const DURATION_MS = 3000;
/** Plus long quand une action est proposée : le temps de la lire et de cliquer. */
const ACTION_DURATION_MS = 8000;

/**
 * Notifications brèves (« Copié », « Validée »…), affichées par `Toaster` (sonner depuis la
 * refonte R1). Retirées au bout de 3 s, 8 s quand une action est proposée (« Réessayer »).
 * Trois au plus à l'écran.
 */
export function toast(message: string, tone: ToastTone = "neutral", action?: ToastAction) {
  const options = {
    duration: action ? ACTION_DURATION_MS : DURATION_MS,
    action: action ? { label: action.label, onClick: () => action.onClick() } : undefined,
  };
  if (tone === "success") sonner.success(message, options);
  else if (tone === "danger") sonner.error(message, options);
  else sonner(message, options);
}
