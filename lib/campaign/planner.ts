/**
 * Planificateur de campagne (section 8.4). Dates calculées uniquement depuis la date
 * d'annonce, la date de l'événement et les jalons confirmés de sa fiche : aucune date ni
 * aucun horaire inventé. Une étape qui dépend d'un jalon non confirmé reste sans date.
 * Logique pure.
 */
import { formatDate } from "@/lib/format";
import { addDays, daysBetween, dayOf, type DayKey } from "@/lib/calendar/time";
import type { CalendarPrefs, Fighter, HexEvent, MilestoneType, Platform } from "@/types/domain";
import type { CampaignIntensity, CampaignStep, StepDependency } from "@/types/v2";
import { PLATFORMS_BY_FORMAT } from "./blueprint-types";
import { blueprintFor, type CardPosition, type StepBlueprint } from "./blueprints";
import { stepBrief } from "./step-brief";

export { PLATFORMS_BY_FORMAT };

export const DEFAULT_PREFERRED_TIMES = ["12:30", "18:30"] as const;
const MILESTONES = new Set<string>(["weigh_in", "press_conference", "open_workout", "media_day"]);

/** Charge déjà prévue : posts du calendrier, étapes des autres campagnes du même événement. */
export interface BusySlot {
  day: DayKey;
  platforms: readonly Platform[];
  categoryId?: string;
}

export interface PlannerInput {
  campaignId: string;
  fighters: readonly [Fighter, Fighter];
  event?: HexEvent;
  cardPosition: CardPosition;
  titleFight: boolean;
  intensity: CampaignIntensity;
  /** Date de la génération source, sinon aujourd'hui. */
  announceDay: DayKey;
  today: DayKey;
  timeZone: string;
  prefs: Pick<CalendarPrefs, "maxPostsPerDay" | "preferredTimes">;
  busy: readonly BusySlot[];
  /** Angle validé du storyline (repris par les étapes). */
  angle: string;
  makeId: () => string;
}

export const isMilestone = (dep?: StepDependency): dep is MilestoneType =>
  Boolean(dep && MILESTONES.has(dep));

export const eventDayOf = (event?: HexEvent): DayKey | undefined => event?.date?.slice(0, 10);

/** Jour d'un jalon, seulement s'il est confirmé et daté dans la fiche événement. */
export function milestoneDay(
  event: HexEvent | undefined,
  type: MilestoneType,
  timeZone: string,
): DayKey | undefined {
  const milestone = event?.milestones.find((m) => m.type === type && m.confirmed && m.date);
  return milestone?.date ? dayOf(milestone.date, timeZone) : undefined;
}

/** Jour d'une étape, ou `undefined` : événement sans date ou jalon non confirmé. */
export function stepDay(
  step: Pick<CampaignStep, "relativeDay" | "dependsOn">,
  event: HexEvent | undefined,
  timeZone: string,
): DayKey | undefined {
  const eventDay = eventDayOf(event);
  if (!eventDay) return undefined;
  if (isMilestone(step.dependsOn)) return milestoneDay(event, step.dependsOn, timeZone);
  return addDays(eventDay, step.relativeDay);
}

/** « J-7 », « J », « J+1 ». */
export const relativeLabel = (relativeDay: number) =>
  relativeDay === 0 ? "J" : relativeDay < 0 ? `J${relativeDay}` : `J+${relativeDay}`;

function candidateDay(
  bp: StepBlueprint,
  input: PlannerInput,
  eventDay: DayKey,
): DayKey | undefined {
  switch (bp.anchor.kind) {
    case "announce":
      return addDays(input.announceDay, bp.anchor.offset);
    case "midpoint":
      return addDays(input.announceDay, Math.floor(daysBetween(input.announceDay, eventDay) / 2));
    case "event":
      return addDays(eventDay, bp.anchor.offset);
    case "milestone":
      return milestoneDay(input.event, bp.anchor.milestone, input.timeZone);
  }
}

export function planSteps(input: PlannerInput): CampaignStep[] {
  const [A, B] = input.fighters;
  const names = {
    A: `${A.firstName} ${A.lastName}`.trim(),
    B: `${B.firstName} ${B.lastName}`.trim(),
  };
  const eventDay = eventDayOf(input.event);
  const load = new Map<string, number>();
  const categories = new Set<string>();
  const occupy = (day: DayKey, platforms: readonly Platform[], categoryId?: string) => {
    for (const p of platforms) load.set(`${day}|${p}`, (load.get(`${day}|${p}`) ?? 0) + 1);
    if (categoryId) categories.add(`${day}|${categoryId}`);
  };
  for (const slot of input.busy) occupy(slot.day, slot.platforms, slot.categoryId);
  const conflict = (day: DayKey, platforms: readonly Platform[], categoryId: string) =>
    platforms.some((p) => (load.get(`${day}|${p}`) ?? 0) >= input.prefs.maxPostsPerDay) ||
    (categoryId === "daily_fighter_intro" && categories.has(`${day}|${categoryId}`));
  const timesTaken = new Map<DayKey, Set<string>>();

  return blueprintFor(input.cardPosition, input.intensity).map((bp, order) => {
    const platforms = PLATFORMS_BY_FORMAT[bp.format];
    const id = input.makeId();
    let status: CampaignStep["status"] = "proposed";
    let note: string | undefined;
    let day = eventDay ? candidateDay(bp, input, eventDay) : undefined;
    const flexible = bp.anchor.kind === "announce" || bp.anchor.kind === "midpoint";

    if (day && eventDay) {
      if (flexible && day >= eventDay) {
        status = "removed";
        note = "Pas assez de temps avant l'événement.";
      } else if (day < input.today) {
        if (flexible) {
          note = `À rattraper : prévu le ${formatDate(day)}.`;
          day = input.today;
        } else {
          status = "removed";
          note = "Date passée.";
        }
      }
      if (status !== "removed" && conflict(day, platforms, bp.categoryId)) {
        let moved: DayKey | undefined;
        for (let shift = 1; flexible && shift <= 3 && !moved; shift += 1) {
          const next = addDays(day, shift);
          if (next < eventDay && !conflict(next, platforms, bp.categoryId)) moved = next;
        }
        if (moved) {
          note = [note, "Décalé : le jour prévu était déjà chargé."].filter(Boolean).join(" ");
          day = moved;
        } else {
          note = [note, "Jour chargé : plus de posts que le maximum prévu."]
            .filter(Boolean)
            .join(" ");
        }
      }
      if (status !== "removed") occupy(day, platforms, bp.categoryId);
    }

    // Heure : paramètre « heures préférées » de la plateforme, jamais un horaire d'événement.
    const times = input.prefs.preferredTimes[platforms[0]!] ?? [...DEFAULT_PREFERRED_TIMES];
    const ordered = bp.format === "story" ? times : [...times].reverse();
    const taken = day ? (timesTaken.get(day) ?? new Set<string>()) : new Set<string>();
    const suggestedTime = ordered.find((t) => !taken.has(t)) ?? ordered[0];
    if (day && suggestedTime) timesTaken.set(day, taken.add(suggestedTime));

    const relativeDay = day && eventDay ? daysBetween(eventDay, day) : bp.nominal;
    return {
      id,
      order,
      phase: bp.phase,
      title: bp.title(names),
      objective: bp.objective(names),
      relativeDay,
      suggestedTime,
      dependsOn: bp.dependsOn,
      platforms,
      format: bp.format,
      mode: bp.mode,
      categoryId: bp.categoryId,
      angle: bp.key === "stakes" || bp.key === "announce" ? input.angle : "",
      briefDraft: stepBrief(bp, { ...input, names, stepId: id, relativeDay }),
      status,
      proposedBy: "native",
      note,
    };
  });
}
