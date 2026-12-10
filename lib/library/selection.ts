/**
 * Actions groupées de la bibliothèque (refonte R5) : ce que chaque action fera sur une
 * sélection, calculé avant d'écrire. Logique pure.
 */
import type { Wording } from "@/types/domain";

export interface ReferencePlan {
  /** Publications dont le marqueur change, déjà mises à jour. */
  changed: Wording[];
  /** Déjà dans l'état demandé. */
  unchanged: number;
  /** Exemples fictifs écartés : ils ne servent jamais de référence de style. */
  demos: number;
}

/** Ajouter (`value` vrai) ou retirer des références de style toute une sélection. */
export function planReferences(
  selection: readonly Wording[],
  value: boolean,
  now: Date,
): ReferencePlan {
  const plan: ReferencePlan = { changed: [], unchanged: 0, demos: 0 };
  for (const wording of selection) {
    if (value && wording.isDemo) plan.demos += 1;
    else if (wording.isReference === value) plan.unchanged += 1;
    else plan.changed.push({ ...wording, isReference: value, updatedAt: now.toISOString() });
  }
  return plan;
}

/** Résumé affiché après l'action : « 3 publications ajoutées aux références ». */
export function referenceMessage(plan: ReferencePlan, value: boolean): string {
  const n = plan.changed.length;
  const verb = value ? "ajoutée" : "retirée";
  const target = value ? "aux références" : "des références";
  const main =
    n === 0
      ? "Aucune publication à modifier"
      : `${n} publication${n > 1 ? "s" : ""} ${verb}${n > 1 ? "s" : ""} ${target}`;
  const notes: string[] = [];
  if (plan.demos > 0) {
    notes.push(
      `${plan.demos} exemple${plan.demos > 1 ? "s" : ""} fictif${plan.demos > 1 ? "s" : ""} ignoré${plan.demos > 1 ? "s" : ""}`,
    );
  }
  return notes.length > 0 ? `${main} (${notes.join(", ")})` : main;
}

/** Exemples fictifs exclus de l'export CSV (même règle que l'export complet). */
export const exportable = (selection: readonly Wording[]): Wording[] =>
  selection.filter((w) => !w.isDemo);
