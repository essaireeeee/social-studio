/**
 * Écritures du calendrier : enregistrer un élément et ses rappels, appliquer une
 * modification (série comprise), annuler, marquer publié, posts manqués.
 * Toute écriture passe par `DataRepository`. Chaque modification renvoie un instantané
 * de ce qu'elle a touché, pour la bannière « Annuler ».
 */
import type { DataRepository } from "@/lib/database/repository";
import { createWording } from "@/lib/database/wording-factory";
import { checkDuplicate, dedupeItems } from "@/lib/library/actions";
import { markPublished } from "@/lib/studio/revisions";
import type { CalendarItem, Reminder } from "@/types/v2";
import type { EditResult } from "./edit";
import { markMissed } from "./items";
import { buildReminders, rescheduleReminders } from "./reminders";

export interface CalendarSnapshot {
  items: CalendarItem[];
  reminders: Reminder[];
  /** Éléments créés par la modification (supprimés par l'annulation). */
  created: string[];
}

const newId = () => crypto.randomUUID();

export const remindersOf = (repository: DataRepository, itemId: string) =>
  repository.reminders.list({ where: { index: "calendarItemId", equals: itemId } });

async function deleteReminders(repository: DataRepository, itemId: string) {
  for (const reminder of await remindersOf(repository, itemId)) {
    await repository.reminders.delete(reminder.id);
  }
}

/** Crée ou remplace un élément ; `offsets` remplace ses rappels s'il est fourni. */
export async function saveItem(
  repository: DataRepository,
  item: CalendarItem,
  options: { offsets?: readonly number[]; now: Date; timeZone: string },
): Promise<CalendarItem> {
  return repository.transaction(async () => {
    const stored = await repository.calendarItems.put(item);
    if (options.offsets) {
      await deleteReminders(repository, item.id);
      const reminders = buildReminders(
        stored,
        options.offsets,
        options.now,
        options.timeZone,
        newId,
      );
      if (reminders.length) await repository.reminders.bulkPut(reminders);
    } else {
      const current = await remindersOf(repository, item.id);
      const updated = rescheduleReminders(current, stored, options.now, options.timeZone);
      await deleteReminders(repository, item.id);
      if (updated.length) await repository.reminders.bulkPut(updated);
    }
    return stored;
  });
}

/** Applique le résultat d'une modification (série comprise) et renvoie l'instantané d'avant. */
export async function applyEdit(
  repository: DataRepository,
  result: EditResult,
  options: { now: Date; timeZone: string },
): Promise<CalendarSnapshot> {
  return repository.transaction(async () => {
    const touched = [...result.updated.map((i) => i.id), ...result.deleted];
    const snapshot: CalendarSnapshot = {
      items: [],
      reminders: [],
      created: result.created.map((i) => i.id),
    };
    for (const id of touched) {
      const before = await repository.calendarItems.get(id);
      if (before) snapshot.items.push(before);
      snapshot.reminders.push(...(await remindersOf(repository, id)));
    }
    for (const item of result.updated) await saveItem(repository, item, options);
    for (const item of result.created) {
      // Une occurrence détachée ou une nouvelle série garde les rappels de la série.
      const source = snapshot.reminders.filter((r) => touched.includes(r.calendarItemId));
      const offsets = [...new Set(source.map((r) => r.offsetMinutes))];
      await saveItem(repository, item, { ...options, offsets });
    }
    for (const id of result.deleted) {
      await deleteReminders(repository, id);
      await repository.calendarItems.delete(id);
    }
    return snapshot;
  });
}

/** Annule une modification : éléments et rappels d'avant, éléments créés retirés. */
export async function restoreSnapshot(repository: DataRepository, snapshot: CalendarSnapshot) {
  await repository.transaction(async () => {
    for (const id of snapshot.created) {
      await deleteReminders(repository, id);
      await repository.calendarItems.delete(id);
    }
    for (const item of snapshot.items) {
      await deleteReminders(repository, item.id);
      await repository.calendarItems.put(item);
    }
    if (snapshot.reminders.length) await repository.reminders.bulkPut(snapshot.reminders);
  });
}

/** Posts passés sans publication : statut « Non publié » (au chargement). */
export async function detectMissed(
  repository: DataRepository,
  now: Date,
  timeZone: string,
): Promise<CalendarItem[]> {
  const missed = markMissed(await repository.calendarItems.list(), now, timeZone);
  if (missed.length) await repository.calendarItems.bulkPut(missed);
  return missed;
}

export interface PublishOutcome {
  item: CalendarItem;
  /** Publication créée ou mise à jour dans la bibliothèque. */
  wordingId?: string;
  /** Raison pour laquelle rien n'a été ajouté à la bibliothèque. */
  note?: string;
}

/**
 * « Marquer comme publié » (section 7.4), après confirmation du CM : statut, heure réelle,
 * lien ; la génération liée passe « Publiée » ; la publication entre dans la bibliothèque
 * avec le statut `published` (sauf doublon ou texte absent).
 */
export async function markItemPublished(
  repository: DataRepository,
  item: CalendarItem,
  input: { publishedAt: string; url?: string },
  now: Date,
): Promise<PublishOutcome> {
  const published: CalendarItem = {
    ...item,
    status: "published",
    publishedAt: input.publishedAt,
    publishedUrl: input.url ?? item.publishedUrl,
    updatedAt: now.toISOString(),
  };
  await repository.calendarItems.put(published);
  for (const reminder of await remindersOf(repository, item.id)) {
    if (!reminder.dismissedAt)
      await repository.reminders.put({ ...reminder, dismissedAt: now.toISOString() });
  }

  const generation = item.generationId
    ? await repository.generations.get(item.generationId)
    : undefined;
  if (generation) {
    const variant =
      generation.variants.find((v) => v.revisions.at(-1)?.text === item.finalText) ??
      generation.variants.find((v) => v.selected) ??
      generation.variants[0];
    if (variant) {
      await repository.generations.put(
        markPublished(generation, variant.id, {
          publishedAt: input.publishedAt,
          url: input.url,
          now,
        }),
      );
    }
  }

  const text = item.finalText?.trim();
  const mode = item.mode ?? generation?.brief.mode;
  const categoryId = item.categoryId ?? generation?.brief.categoryId;
  if (!text)
    return { item: published, note: "Aucun texte lié : rien n'est ajouté à la bibliothèque." };
  if (!mode || !categoryId)
    return { item: published, note: "Catégorie inconnue : rien n'est ajouté à la bibliothèque." };

  const existingId = generation?.savedToLibraryId;
  const existing = existingId ? await repository.wordings.get(existingId) : undefined;
  if (existing) {
    await repository.wordings.put({
      ...existing,
      status: "published",
      date: input.publishedAt,
      instagramUrl:
        input.url && /instagram\.com/.test(input.url) ? input.url : existing.instagramUrl,
      updatedAt: now.toISOString(),
    });
    return { item: published, wordingId: existing.id };
  }
  const duplicate = await checkDuplicate(text, dedupeItems(await repository.wordings.list()));
  if (duplicate.kind !== "new") {
    return { item: published, note: "Déjà dans la bibliothèque : aucun doublon créé." };
  }
  const wording = await createWording(
    {
      text,
      mode,
      categoryId,
      platform: item.platforms[0] ?? generation?.brief.platform ?? "instagram",
      source: "studio",
      status: "published",
      eventId: item.eventId,
      fighterIds: item.fighterIds,
      date: input.publishedAt,
      instagramUrl: input.url && /instagram\.com/.test(input.url) ? input.url : undefined,
    },
    now,
  );
  await repository.wordings.put(wording);
  if (generation) {
    const fresh = await repository.generations.get(generation.id);
    if (fresh) await repository.generations.put({ ...fresh, savedToLibraryId: wording.id });
  }
  return { item: published, wordingId: wording.id };
}
