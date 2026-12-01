/**
 * Contexte des générateurs : publications réelles (jamais les exemples fictifs), éléments
 * planifiés, et petites aides de calcul communes. Logique pure.
 */
import { addDays, daysBetween, dayOf, todayKey, type DayKey } from "@/lib/calendar/time";
import { getCategory } from "@/lib/categories/registry";
import { normalizeText } from "@/lib/editorial/text-utils";
import { eventLabelOf, findEvent, findFighter } from "@/lib/generation/native/context";
import { finalTextOf } from "@/lib/history/history";
import type { Fighter, Generation, HexEvent } from "@/types/domain";
import type { CalendarItem } from "@/types/v2";
import type { Publication, SuggestionContext, SuggestionInput } from "./types";

export const fighterName = (f: Pick<Fighter, "firstName" | "lastName">) =>
  `${f.firstName} ${f.lastName}`.trim();

export const eventLabel = (e: Pick<HexEvent, "name" | "number">) => eventLabelOf(e.name, e.number);

export const eventDay = (e: HexEvent): DayKey | undefined => e.date?.slice(0, 10);

/** Nom complet présent comme suite de mots entière dans le texte normalisé. */
function mentions(normalized: string, name: string): boolean {
  const needle = normalizeText(name);
  if (needle.length < 3) return false;
  const at = ` ${normalized.replace(/[^\p{L}\p{N}]+/gu, " ")} `;
  return at.includes(` ${needle.replace(/[^\p{L}\p{N}]+/gu, " ")} `);
}

function mentionedFighters(text: string, fighters: readonly Fighter[]): string[] {
  const normalized = normalizeText(text);
  return fighters.filter((f) => mentions(normalized, fighterName(f))).map((f) => f.id);
}

/** Combattants cités dans les champs « combattant » d'un brief. */
function briefFighters(generation: Generation, fighters: readonly Fighter[]): string[] {
  const category = getCategory(generation.brief.categoryId);
  const keys = [...(category?.required ?? []), ...(category?.optional ?? [])];
  const ids: string[] = [];
  for (const key of keys) {
    const value = generation.brief.fields[key];
    for (const v of Array.isArray(value) ? value : [value]) {
      if (typeof v !== "string") continue;
      const fighter = findFighter(v, fighters);
      if (fighter) ids.push(fighter.id);
    }
  }
  return ids;
}

const unique = <T>(values: T[]) => [...new Set(values)];

/** Publications réelles, de la plus récente à la plus ancienne. */
export function publicationsOf(input: SuggestionInput): Publication[] {
  const { timeZone, fighters, events } = input;
  const result: Publication[] = [];
  const inLibrary = new Set<string>();
  for (const w of input.wordings) {
    if (w.isDemo || !w.date) continue;
    inLibrary.add(w.id);
    result.push({
      id: w.id,
      source: "wording",
      day: dayOf(w.date, timeZone),
      iso: w.date,
      mode: w.mode,
      categoryId: w.categoryId,
      fighterIds: unique([...w.fighterIds, ...mentionedFighters(w.text, fighters)]),
      eventId: w.eventId,
      url: w.instagramUrl,
    });
  }
  for (const g of input.generations) {
    if (!g.publishedAt || (g.savedToLibraryId && inLibrary.has(g.savedToLibraryId))) continue;
    const eventValue = g.brief.fields.event;
    result.push({
      id: g.id,
      source: "history",
      day: dayOf(g.publishedAt, timeZone),
      iso: g.publishedAt,
      mode: g.brief.mode,
      categoryId: g.brief.categoryId,
      fighterIds: unique([
        ...briefFighters(g, fighters),
        ...mentionedFighters(finalTextOf(g), fighters),
      ]),
      eventId: typeof eventValue === "string" ? findEvent(eventValue, events)?.id : undefined,
      url: g.publishedUrl,
    });
  }
  return result.sort((a, b) => (a.iso < b.iso ? 1 : a.iso > b.iso ? -1 : 0));
}

export function buildContext(input: SuggestionInput): SuggestionContext {
  const today = todayKey(input.now, input.timeZone);
  const planned = input.calendarItems
    .filter((i) => i.type !== "event" && i.status !== "cancelled" && i.scheduledAt)
    .map((item) => ({ item, day: dayOf(item.scheduledAt!, input.timeZone) }));
  return { ...input, today, publications: publicationsOf(input), planned };
}

/** Une donnée réelle au moins : sinon, l'écran Idées explique d'où viennent les suggestions. */
export function hasRealData(input: SuggestionInput): boolean {
  return (
    input.wordings.some((w) => !w.isDemo) ||
    input.generations.length > 0 ||
    input.events.length > 0 ||
    input.calendarItems.length > 0 ||
    input.campaigns.length > 0
  );
}

/** « aujourd'hui », « demain », « dans 12 jours ». */
export function inDays(days: number): string {
  if (days <= 0) return "aujourd'hui";
  if (days === 1) return "demain";
  return `dans ${days} jours`;
}

/** « il y a 9 jours », « hier », « aujourd'hui ». */
export function daysAgo(days: number): string {
  if (days <= 0) return "aujourd'hui";
  if (days === 1) return "hier";
  return `il y a ${days} jours`;
}

export const since = (ctx: SuggestionContext, day: DayKey) => daysBetween(day, ctx.today);
export const until = (ctx: SuggestionContext, day: DayKey) => daysBetween(ctx.today, day);

/** Dernière publication qui remplit la condition (la liste est triée, la plus récente d'abord). */
export const lastPublication = (ctx: SuggestionContext, test: (p: Publication) => boolean) =>
  ctx.publications.find(test);

/** Éléments planifiés (hors annulés et publiés) entre deux jours inclus. */
export function plannedBetween(
  ctx: SuggestionContext,
  from: DayKey,
  to: DayKey,
  test: (item: CalendarItem) => boolean = () => true,
) {
  return ctx.planned.filter(
    ({ item, day }) => day >= from && day <= to && item.status !== "published" && test(item),
  );
}

/** Fiche à jour (moins de 90 jours) : source fraîche. */
export function freshness(updatedAt: string, now: Date): number {
  const days = (now.getTime() - new Date(updatedAt).getTime()) / 86_400_000;
  return days <= 90 ? 5 : 2;
}

/** Événements datés dans les `horizon` prochains jours, aujourd'hui compris. */
export function upcomingEvents(ctx: SuggestionContext, horizon: number) {
  return ctx.events
    .map((event) => ({ event, day: eventDay(event) }))
    .filter((e): e is { event: HexEvent; day: DayKey } => Boolean(e.day))
    .filter(({ day }) => day >= ctx.today && day <= addDays(ctx.today, horizon));
}

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Math.round(value)));

/** Libellé court d'une publication source : « Post du 3 déc. » */
export function publicationLabel(p: Publication): string {
  const [y, m, d] = p.day.split("-").map(Number) as [number, number, number];
  const date = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
  return `${getCategory(p.categoryId)?.label ?? "Post"} du ${date}`;
}
