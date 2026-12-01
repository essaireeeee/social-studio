"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { hasRealData, publicationsOf } from "@/lib/suggestions/context";
import { refreshSuggestions } from "@/lib/suggestions/refresh";
import type { SuggestionInput } from "@/lib/suggestions/types";
import type { Settings } from "@/types/domain";
import type { Suggestion } from "@/types/v2";
import { useRepository } from "./useRepository";

type Inputs = Omit<SuggestionInput, "now">;

export interface SuggestionsView {
  suggestions: Suggestion[];
  settings: Settings;
  /** Heure du dernier recalcul dans cette session. */
  updatedAt?: Date;
  realData: boolean;
  /** Dernière publication enregistrée (bibliothèque datée ou génération publiée). */
  lastPublication?: string;
  /** Recalcul immédiat (« Actualiser »). */
  refresh: () => Promise<void>;
}

/**
 * Suggestions de l'écran Idées et de l'Accueil (section 9.5). Recalculées au chargement et à
 * chaque changement des données lues (publication marquée, élément planifié, article
 * retenu) ; le résultat est écrit dans la table `suggestions`, lue en direct.
 */
export function useSuggestions(): SuggestionsView | undefined {
  const repository = useRepository();
  const [updatedAt, setUpdatedAt] = useState<Date>();
  const inputs = useLiveQuery(async (): Promise<(Inputs & { settings: Settings }) | undefined> => {
    if (!repository) return undefined;
    const [
      wordings,
      generations,
      fighters,
      events,
      calendarItems,
      campaigns,
      engagement,
      newsItems,
      newsSources,
      settings,
    ] = await Promise.all([
      repository.wordings.list(),
      repository.generations.list(),
      repository.fighters.list(),
      repository.events.list(),
      repository.calendarItems.list(),
      repository.campaigns.list(),
      repository.engagement.list(),
      repository.newsItems.list(),
      repository.newsSources.list(),
      repository.getSettings(),
    ]);
    return {
      timeZone: settings.calendar.timeZone,
      wordings,
      generations,
      fighters,
      events,
      calendarItems,
      campaigns,
      engagement,
      newsItems,
      newsSources,
      settings,
    };
  }, [repository]);
  const suggestions = useLiveQuery(
    async () => (repository ? repository.suggestions.list() : undefined),
    [repository],
  );

  useEffect(() => {
    if (!repository || !inputs) return;
    let cancelled = false;
    const now = new Date();
    void refreshSuggestions(repository, { ...inputs, now }).then(() => {
      if (!cancelled) setUpdatedAt(now);
    });
    return () => {
      cancelled = true;
    };
  }, [repository, inputs]);

  const refresh = async () => {
    if (!repository || !inputs) return;
    const now = new Date();
    await refreshSuggestions(repository, { ...inputs, now });
    setUpdatedAt(now);
  };

  if (!inputs || !suggestions) return undefined;
  const input = { ...inputs, now: updatedAt ?? new Date(0) };
  return {
    suggestions,
    settings: inputs.settings,
    updatedAt,
    realData: hasRealData(input),
    lastPublication: publicationsOf(input)[0]?.iso,
    refresh,
  };
}
