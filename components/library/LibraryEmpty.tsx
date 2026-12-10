"use client";

import { Button } from "@/components/ui/button";

interface LibraryEmptyProps {
  /** Nombre total de publications en base, démos comprises. */
  total: number;
  demos: number;
  includeDemo: boolean;
  onShowDemos: () => void;
  onReset: () => void;
}

/** État vide de la Bibliothèque : base vide, démos seules, ou recherche sans résultat. */
export function LibraryEmpty({
  total,
  demos,
  includeDemo,
  onShowDemos,
  onReset,
}: LibraryEmptyProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border p-10 text-center text-13 text-muted-foreground">
      {total === 0 ? (
        <p>La bibliothèque est vide. Ajoutez une publication ou importez celles déjà publiées.</p>
      ) : demos === total && !includeDemo ? (
        <>
          <p>
            La bibliothèque ne contient que des exemples fictifs. Importez les publications
            officielles de HEXAGONE MMA pour construire son ADN éditorial.
          </p>
          <Button variant="secondary" onClick={onShowDemos}>
            Afficher les exemples fictifs
          </Button>
        </>
      ) : (
        <>
          <p>Aucune publication ne correspond à la recherche.</p>
          <Button variant="secondary" onClick={onReset}>
            Réinitialiser les filtres
          </Button>
        </>
      )}
    </div>
  );
}
