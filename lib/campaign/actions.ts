/**
 * Écritures des campagnes : enregistrer, changer le statut ou le contenu d'une étape,
 * « Tout ajouter au calendrier », export CSV du plan. Toute écriture passe par
 * `DataRepository`.
 */
import Papa from "papaparse";
import { saveItem } from "@/lib/calendar/actions";
import { dayOf, toUtcIso } from "@/lib/calendar/time";
import { UTF8_BOM } from "@/lib/data/export";
import type { DataRepository } from "@/lib/database/repository";
import type { HexEvent } from "@/types/domain";
import type { CalendarItem, Campaign, CampaignStep } from "@/types/v2";
import { PHASE_LABELS, STEP_STATUS_LABELS } from "./labels";
import { relativeLabel, stepDay, type BusySlot } from "./planner";

export function updateStep(
  campaign: Campaign,
  stepId: string,
  patch: Partial<CampaignStep>,
  now: Date,
): Campaign {
  return {
    ...campaign,
    steps: campaign.steps.map((s) => (s.id === stepId ? { ...s, ...patch } : s)),
    updatedAt: now.toISOString(),
  };
}

/** Élément du calendrier d'une étape : « Idée » datée, ou « À confirmer » sans date. */
export function stepCalendarItem(
  campaign: Campaign,
  step: CampaignStep,
  event: HexEvent | undefined,
  options: { timeZone: string; now: Date; id: string },
): CalendarItem {
  const day = stepDay(step, event, options.timeZone);
  const stamp = options.now.toISOString();
  return {
    id: options.id,
    type: "campaign_step",
    status: day ? "idea" : "to_confirm",
    title: step.title,
    scheduledAt: day ? toUtcIso(day, step.suggestedTime ?? "18:30", options.timeZone) : undefined,
    allDay: false,
    platforms: step.platforms,
    format: step.format,
    mode: step.mode,
    categoryId: step.categoryId,
    briefDraft: step.briefDraft,
    campaignId: campaign.id,
    eventId: campaign.eventId,
    fighterIds: campaign.fighterIds,
    notes: [step.objective, step.angle].filter(Boolean).join("\n") || undefined,
    createdAt: stamp,
    updatedAt: stamp,
  };
}

/**
 * Étape à envoyer au calendrier : acceptée, ou, avec `includeProposed`, encore proposée par
 * le plan natif. Une étape retirée ou une proposition de l'IA non acceptée n'y va jamais.
 */
export function isAddable(step: CampaignStep, includeProposed = false): boolean {
  if (step.calendarItemId) return false;
  if (step.status === "accepted") return true;
  return includeProposed && step.status === "proposed" && step.proposedBy !== "ai";
}

/**
 * « Tout ajouter au calendrier » (sections 8.6 et 12) : les étapes acceptées, pas encore
 * planifiées, deviennent des éléments du calendrier avec les rappels par défaut. Avec
 * `includeProposed`, le plan natif part en un geste (les étapes retirées restent dehors).
 */
export async function addAcceptedToCalendar(
  repository: DataRepository,
  campaign: Campaign,
  event: HexEvent | undefined,
  options: {
    timeZone: string;
    now: Date;
    reminders: readonly number[];
    only?: string;
    includeProposed?: boolean;
  },
): Promise<{ campaign: Campaign; created: number; undated: number }> {
  let next = campaign;
  let created = 0;
  let undated = 0;
  const targets = campaign.steps.filter((s) =>
    options.only
      ? s.id === options.only && !s.calendarItemId
      : isAddable(s, options.includeProposed),
  );
  for (const step of targets) {
    const item = stepCalendarItem(campaign, step, event, { ...options, id: crypto.randomUUID() });
    await saveItem(repository, item, {
      offsets: item.scheduledAt ? options.reminders : [],
      now: options.now,
      timeZone: options.timeZone,
    });
    next = updateStep(next, step.id, { status: "scheduled", calendarItemId: item.id }, options.now);
    created += 1;
    if (!item.scheduledAt) undated += 1;
  }
  if (created && next.status === "draft") next = { ...next, status: "active" };
  await repository.campaigns.put(next);
  return { campaign: next, created, undated };
}

/** Plan de la campagne en CSV (séparateur « ; », BOM, lisible par un tableur). */
export function planCsv(campaign: Campaign, event: HexEvent | undefined, timeZone: string): string {
  const rows = campaign.steps
    .filter((s) => s.status !== "removed")
    .map((s) => {
      const day = stepDay(s, event, timeZone);
      return {
        Ordre: s.order + 1,
        Phase: PHASE_LABELS[s.phase],
        Étape: s.title,
        Date: day ?? "",
        Repère: relativeLabel(s.relativeDay),
        Heure: day ? (s.suggestedTime ?? "") : "",
        Format: s.format ?? "",
        Plateformes: s.platforms.join(", "),
        Catégorie: s.categoryId,
        Statut: STEP_STATUS_LABELS[s.status],
        Objectif: s.objective,
        Angle: s.angle,
      };
    });
  return `${UTF8_BOM}${Papa.unparse(rows, { delimiter: ";", newline: "\r\n" })}\r\n`;
}

/**
 * Charge déjà prévue (section 8.4, conflits) : posts du calendrier et étapes datées des autres
 * campagnes actives du même événement.
 */
export function busySlots(
  items: readonly CalendarItem[],
  campaigns: readonly Campaign[],
  events: readonly HexEvent[],
  options: { timeZone: string; eventId?: string; excludeCampaignId?: string },
): BusySlot[] {
  const slots: BusySlot[] = items
    .filter((i) => i.scheduledAt && i.type !== "reminder" && i.status !== "cancelled")
    .map((i) => ({
      day: dayOf(i.scheduledAt!, options.timeZone),
      platforms: i.platforms,
      categoryId: i.categoryId,
    }));
  for (const other of campaigns) {
    if (other.id === options.excludeCampaignId || other.status !== "active") continue;
    if (!options.eventId || other.eventId !== options.eventId) continue;
    const event = events.find((e) => e.id === other.eventId);
    for (const step of other.steps) {
      // Une étape déjà au calendrier est comptée par son élément.
      if (step.status === "removed" || step.calendarItemId) continue;
      const day = stepDay(step, event, options.timeZone);
      if (day) slots.push({ day, platforms: step.platforms, categoryId: step.categoryId });
    }
  }
  return slots;
}

const HASHTAG = /^#[\p{L}\p{N}_]+$/u;

/**
 * Hashtag de campagne facultatif (section 8.5) : groupe de type `campaign`, proposé sur
 * chaque étape. Vide : le groupe est retiré des étapes (il reste dans les groupes).
 */
export async function setCampaignHashtag(
  repository: DataRepository,
  campaign: Campaign,
  tag: string,
  now: Date,
): Promise<Campaign> {
  const value = tag.trim() ? (tag.trim().startsWith("#") ? tag.trim() : `#${tag.trim()}`) : "";
  if (value && !HASHTAG.test(value))
    throw new Error("Hashtag invalide : lettres, chiffres et _ uniquement.");
  let groupId = campaign.hashtagGroupId;
  if (value) {
    groupId ??= crypto.randomUUID();
    await repository.hashtagGroups.put({
      id: groupId,
      name: `Campagne · ${campaign.name}`,
      kind: "campaign",
      tags: [value],
      defaultOn: false,
      modes: ["live", "daily"],
      order: 100,
    });
  }
  const steps = campaign.steps.map((s) => {
    const others = (s.briefDraft.hashtagIds ?? []).filter((id) => id !== campaign.hashtagGroupId);
    return {
      ...s,
      briefDraft: { ...s.briefDraft, hashtagIds: value && groupId ? [...others, groupId] : others },
    };
  });
  const next = {
    ...campaign,
    steps,
    hashtagGroupId: value ? groupId : undefined,
    updatedAt: now.toISOString(),
  };
  await repository.campaigns.put(next);
  return next;
}
