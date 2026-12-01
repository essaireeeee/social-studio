/** Lien entre un élément du calendrier et le Studio (sections 7.3 et 7.6). Logique pure. */
import { emptyDraft, type StudioDraft } from "@/lib/studio/draft";
import type { CalendarItem } from "@/types/v2";
import { whenLabel } from "./labels";
import { zonedParts, type DayKey } from "./time";

/** Brouillon du Studio pré-rempli depuis l'élément (brief partiel, catégorie, plateforme). */
export function draftFromItem(item: CalendarItem): StudioDraft {
  const brief = item.briefDraft ?? {};
  const draft = emptyDraft(brief.platform ?? item.platforms[0] ?? "instagram");
  return {
    ...draft,
    categoryId: brief.categoryId ?? item.categoryId,
    fields: { ...(brief.fields ?? {}) } as StudioDraft["fields"],
    ...(brief.hashtagIds ? { hashtagIds: [...brief.hashtagIds] } : {}),
    ...(brief.signatureId ? { signatureId: brief.signatureId } : {}),
    cta: brief.cta,
    freeInstruction: brief.freeInstruction,
  };
}

/** « Présentation de X, jeudi 18 h » (bandeau du Studio). */
export function linkLabel(item: CalendarItem, today: DayKey, timeZone: string): string {
  if (!item.scheduledAt) return `${item.title}, à planifier`;
  const { day, time } = zonedParts(item.scheduledAt, timeZone);
  return `${item.title}, ${whenLabel(day, item.allDay ? undefined : time, today)}`;
}
