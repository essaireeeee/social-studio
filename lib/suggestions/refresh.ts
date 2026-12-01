/**
 * Recalcul des suggestions (section 9.5) : au chargement de l'écran Idées et de l'Accueil, et
 * quand les publications changent. Lit la base, calcule, puis écrit le résultat dans la table
 * `suggestions` en une transaction. Toute écriture passe par `DataRepository`.
 */
import type { DataRepository } from "@/lib/database/repository";
import { generateCandidates, mergeSuggestions } from "./engine";
import type { SuggestionInput } from "./types";

export async function loadSuggestionInput(
  repository: DataRepository,
  now: Date,
): Promise<SuggestionInput> {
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
    now,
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
  };
}

/** Recalcule et enregistre. Renvoie le nombre de suggestions ouvertes. */
export async function refreshSuggestions(
  repository: DataRepository,
  input: SuggestionInput,
  newId: () => string = () => crypto.randomUUID(),
): Promise<number> {
  const candidates = generateCandidates(input);
  return repository.transaction(async () => {
    const stored = await repository.suggestions.list();
    const { put, remove } = mergeSuggestions(candidates, stored, input.now, newId);
    for (const id of remove) await repository.suggestions.delete(id);
    if (put.length) await repository.suggestions.bulkPut(put);
    return put.filter((s) => s.status === "new" || s.status === "seen").length;
  });
}
