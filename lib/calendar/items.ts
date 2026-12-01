/**
 * Éléments du calendrier (section 7.1) : création, planification d'un wording, statuts,
 * posts manqués, surcharge, événements des fiches. Logique pure.
 */
import { getCategory, getField } from "@/lib/categories/registry";
import { eventLabelOf } from "@/lib/generation/native/context";
import type { Generation, HexEvent, Mode, Platform } from "@/types/domain";
import type { CalendarItem, CalendarItemStatus, CalendarItemType, ContentFormat } from "@/types/v2";
import { dayOf, isDateOnly, toUtcIso, type DayKey } from "./time";

export const STATUS_LABELS: Record<CalendarItemStatus, string> = {
  idea: "Idée",
  to_confirm: "À confirmer",
  draft: "Brouillon",
  ready: "Prêt",
  published: "Publié",
  missed: "Non publié",
  cancelled: "Annulé",
};

/** Étapes du contrôle de statut de la fiche (section 7.4). */
export const STATUS_STEPS: readonly CalendarItemStatus[] = ["idea", "draft", "ready", "published"];

export const TYPE_LABELS: Record<CalendarItemType, string> = {
  post: "Post",
  reminder: "Rappel",
  campaign_step: "Étape de campagne",
  event: "Événement",
};

export const FORMAT_LABELS: Record<ContentFormat, string> = {
  post: "Post",
  carousel: "Carrousel",
  reel: "Reel",
  story: "Story",
  video: "Vidéo",
  thread: "Fil",
};

export const PLATFORM_LABELS: Record<Platform, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  x: "X",
  tiktok: "TikTok",
};

/** Couleur d'un élément : rouge LIVE, or DAILY, gris rappel, bordure pour un événement. */
export type ItemTone = "live" | "daily" | "reminder" | "event";
export function itemTone(item: Pick<CalendarItem, "type" | "mode">): ItemTone {
  if (item.type === "event") return "event";
  if (item.type === "reminder") return "reminder";
  return item.mode === "daily" ? "daily" : "live";
}

/** Un élément qui compte comme publication prévue (surcharge, manqués). */
export const isPost = (item: CalendarItem): boolean =>
  item.type === "post" || item.type === "campaign_step";

export const isReadOnly = (item: CalendarItem): boolean => item.type === "event";

export interface ScheduleInput {
  day: DayKey;
  /** « HH:mm » ; absent : journée entière. */
  time?: string;
}

export function scheduledIso({ day, time }: ScheduleInput, timeZone: string): string {
  return time ? toUtcIso(day, time, timeZone) : day;
}

export interface NewItemInput {
  type: Exclude<CalendarItemType, "event">;
  title: string;
  status?: CalendarItemStatus;
  schedule?: ScheduleInput;
  platforms?: Platform[];
  format?: ContentFormat;
  mode?: Mode;
  categoryId?: string;
  notes?: string;
  rrule?: string;
}

export function newItem(
  input: NewItemInput,
  now: Date,
  timeZone: string,
  id: string,
): CalendarItem {
  const stamp = now.toISOString();
  const status = input.status ?? (input.schedule ? "draft" : "idea");
  return {
    id,
    type: input.type,
    status,
    title: input.title.trim(),
    scheduledAt:
      input.schedule && status !== "to_confirm"
        ? scheduledIso(input.schedule, timeZone)
        : undefined,
    allDay: Boolean(input.schedule && !input.schedule.time),
    platforms: input.platforms ?? [],
    format: input.format,
    mode: input.mode,
    categoryId: input.categoryId,
    fighterIds: [],
    rrule: input.rrule,
    notes: input.notes?.trim() || undefined,
    createdAt: stamp,
    updatedAt: stamp,
  };
}

const fighterNames = (generation: Generation): string[] => {
  const fields = generation.brief.fields;
  const keys = fields.winner ? ["winner"] : Object.keys(fields);
  return keys.flatMap((key) => {
    let type: string | undefined;
    try {
      type = getField(key).type;
    } catch {
      type = undefined;
    }
    const value = fields[key];
    if (type !== "fighter") return [];
    if (typeof value === "string") return value.trim() ? [value.trim()] : [];
    return Array.isArray(value) ? value.filter(Boolean) : [];
  });
};

/** « KO / TKO : Karim Fictif », d'après la catégorie et les combattants du brief. */
export function titleFor(generation: Generation): string {
  const label = getCategory(generation.brief.categoryId)?.label ?? "Post";
  const names = [...new Set(fighterNames(generation))].slice(0, 2);
  return names.length ? `${label} : ${names.join(" / ")}` : label;
}

export interface PlanInput {
  schedule: ScheduleInput;
  platforms: Platform[];
  format?: ContentFormat;
  notes?: string;
  text: string;
  title?: string;
}

/** Planifier un wording : le texte validé est copié, la génération liée (section 7.3). */
export function planFromGeneration(
  generation: Generation,
  input: PlanInput,
  now: Date,
  timeZone: string,
  id: string,
): CalendarItem {
  const validated = generation.status === "validated" || generation.status === "published";
  return {
    ...newItem(
      {
        type: "post",
        title: input.title?.trim() || titleFor(generation),
        status: validated ? "ready" : "draft",
        schedule: input.schedule,
        platforms: input.platforms,
        format: input.format,
        mode: generation.brief.mode,
        categoryId: generation.brief.categoryId,
        notes: input.notes,
      },
      now,
      timeZone,
      id,
    ),
    generationId: generation.id,
    finalText: input.text,
    briefDraft: { ...generation.brief },
  };
}

/** Lier un wording à un élément existant (« Enregistrer dans l'élément »). */
export function attachGeneration(
  item: CalendarItem,
  generation: Generation,
  text: string,
  now: Date,
): CalendarItem {
  const validated = generation.status === "validated" || generation.status === "published";
  return {
    ...item,
    generationId: generation.id,
    finalText: text,
    mode: item.mode ?? generation.brief.mode,
    categoryId: item.categoryId ?? generation.brief.categoryId,
    briefDraft: { ...generation.brief },
    status: item.status === "published" ? "published" : validated ? "ready" : "draft",
    updatedAt: now.toISOString(),
  };
}

/** Fin de l'élément : son heure, ou la fin de sa journée s'il est sur la journée entière. */
export function dueTime(item: CalendarItem, timeZone: string): number | undefined {
  if (!item.scheduledAt) return undefined;
  if (item.allDay || isDateOnly(item.scheduledAt)) {
    const day = dayOf(item.scheduledAt, timeZone);
    return new Date(toUtcIso(day, "23:59", timeZone)).getTime() + 59_999;
  }
  return new Date(item.scheduledAt).getTime();
}

/** Posts passés sans être marqués publiés : statut `missed` (une série n'est jamais « manquée »). */
export function markMissed(
  items: readonly CalendarItem[],
  now: Date,
  timeZone: string,
): CalendarItem[] {
  return items.flatMap((item) => {
    if (!isPost(item) || item.rrule) return [];
    if (!["idea", "draft", "ready"].includes(item.status)) return [];
    const due = dueTime(item, timeZone);
    if (due === undefined || due > now.getTime()) return [];
    return [{ ...item, status: "missed" as const, updatedAt: now.toISOString() }];
  });
}

export function duplicateItem(item: CalendarItem, now: Date, id: string): CalendarItem {
  const stamp = now.toISOString();
  return {
    ...item,
    id,
    title: `${item.title} (copie)`,
    status: item.status === "published" || item.status === "missed" ? "draft" : item.status,
    publishedAt: undefined,
    publishedUrl: undefined,
    createdAt: stamp,
    updatedAt: stamp,
  };
}

/** Événements des fiches, en lecture seule, sur leur journée (section 7.1). */
export function eventItems(events: readonly HexEvent[]): CalendarItem[] {
  return events.flatMap((event) => {
    if (!event.date) return [];
    return [
      {
        id: `event:${event.id}`,
        type: "event" as const,
        status: "ready" as const,
        title: eventLabelOf(event.name, event.number),
        scheduledAt: event.date.slice(0, 10),
        allDay: true,
        platforms: [],
        eventId: event.id,
        fighterIds: [],
        notes: [event.venue, event.city].filter(Boolean).join(", ") || undefined,
        createdAt: event.updatedAt,
        updatedAt: event.updatedAt,
      },
    ];
  });
}
