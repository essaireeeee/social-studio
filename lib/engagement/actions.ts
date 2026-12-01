/**
 * Saisie manuelle des statistiques d'un post publié (section 9.3). Formulaire en valeurs
 * texte, validé puis converti ; toute écriture passe par `DataRepository`.
 */
import { isDayKey, toUtcIso } from "@/lib/calendar/time";
import type { DataRepository } from "@/lib/database/repository";
import { parseCount } from "@/lib/import/table";
import type { Engagement } from "@/types/v2";
import { METRICS, type EngagementMetric } from "./stats";

export type EngagementForm = Record<EngagementMetric, string> & { day: string };

export const emptyEngagementForm = (day: string): EngagementForm => ({
  likes: "",
  comments: "",
  shares: "",
  saves: "",
  views: "",
  reach: "",
  day,
});

export function engagementFormErrors(
  form: EngagementForm,
): Partial<Record<keyof EngagementForm, string>> {
  const errors: Partial<Record<keyof EngagementForm, string>> = {};
  if (!isDayKey(form.day)) errors.day = "Date du relevé requise.";
  for (const metric of METRICS) {
    if (form[metric].trim() && parseCount(form[metric]) === undefined)
      errors[metric] = "Nombre entier attendu.";
  }
  if (METRICS.every((m) => !form[m].trim())) errors.likes = "Saisissez au moins une mesure.";
  return errors;
}

export function engagementFromForm(
  form: EngagementForm,
  options: { id: string; wordingId: string; timeZone: string },
): Engagement {
  const counts: Partial<Record<EngagementMetric, number>> = {};
  for (const metric of METRICS) {
    const value = parseCount(form[metric]);
    if (value !== undefined) counts[metric] = value;
  }
  return {
    id: options.id,
    wordingId: options.wordingId,
    recordedAt: toUtcIso(form.day, "12:00", options.timeZone),
    ...counts,
    origin: "manual",
  };
}

export const engagementOf = (repository: DataRepository, wordingId: string) =>
  repository.engagement.list({ where: { index: "wordingId", equals: wordingId } });

export async function saveEngagement(repository: DataRepository, record: Engagement) {
  return repository.engagement.put(record);
}

export async function deleteEngagement(repository: DataRepository, id: string) {
  await repository.engagement.delete(id);
}
