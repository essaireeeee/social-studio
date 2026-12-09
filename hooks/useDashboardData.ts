"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useRepository } from "@/hooks/useRepository";
import type { Generation, Wording } from "@/types/domain";
import type { Engagement } from "@/types/v2";

export interface DashboardData {
  generations: Generation[];
  wordings: Wording[];
  /** Relevés saisis ou importés par le CM (aucune statistique récupérée en ligne). */
  engagement: Engagement[];
}

/** Données de l'Accueil, en direct. `undefined` : chargement. */
export function useDashboardData(): DashboardData | undefined {
  const repository = useRepository();
  return useLiveQuery(async () => {
    if (!repository) return undefined;
    const [generations, wordings, engagement] = await Promise.all([
      repository.generations.list(),
      repository.wordings.list(),
      repository.engagement.list(),
    ]);
    return { generations, wordings, engagement };
  }, [repository]);
}
