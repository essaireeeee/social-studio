/**
 * `anniversary` : résultat marquant il y a 1 an, 2 ans… à plus ou moins 3 jours.
 * - bibliothèque : post de résultat publié (KO, soumission, décision, titre), lien vers lui ;
 * - fiche combattant : victoire de l'historique avec méthode (KO, TKO, soumission) ou liée à
 *   un événement de la base.
 */
import { addDays, daysBetween, type DayKey } from "@/lib/calendar/time";
import { getCategory } from "@/lib/categories/registry";
import { frenchList } from "@/lib/generation/native/context";
import type { Fighter, HexEvent } from "@/types/domain";
import { clamp, eventLabel, fighterName } from "../context";
import { ANNIVERSARY_MAX, ANNIVERSARY_WINDOW } from "../rules";
import { eventSource, fighterSource, publicationSource } from "../sources";
import type { Candidate, Generator, SuggestionContext } from "../types";

const RESULT_CATEGORIES = new Set([
  "live_ko",
  "live_sub",
  "live_decision",
  "live_result",
  "live_champion",
  "live_defense",
]);
const TITLE_CATEGORIES = new Set(["live_champion", "live_defense"]);
const FINISH = /\b(t?ko|soumission|submission)\b/i;

/** Années écoulées si la date anniversaire tombe à ±3 jours d'aujourd'hui. */
function anniversaryOf(ctx: SuggestionContext, day: DayKey) {
  const years = Number(ctx.today.slice(0, 4)) - Number(day.slice(0, 4));
  for (const k of [years - 1, years, years + 1]) {
    if (k < 1) continue;
    const year = Number(day.slice(0, 4)) + k;
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    // 29 février : le 1er mars des années non bissextiles.
    const anniversary =
      day.slice(5) === "02-29" && !leap ? addDays(`${year}-02-28`, 1) : `${year}${day.slice(4)}`;
    const diff = daysBetween(ctx.today, anniversary);
    if (Math.abs(diff) <= ANNIVERSARY_WINDOW) return { years: k, day: anniversary, diff };
  }
  return undefined;
}

const ago = (years: number) => (years === 1 ? "Il y a un an" : `Il y a ${years} ans`);

function retro(
  ctx: SuggestionContext,
  input: {
    key: string;
    title: string;
    why: string;
    sources: Candidate["sources"];
    years: number;
    day: DayKey;
    diff: number;
    subject: string;
    event?: HexEvent;
    titleFight: boolean;
  },
): Candidate {
  return {
    kind: "anniversary",
    dedupeKey: `anniversary:${input.key}:${input.years}`,
    title: input.title,
    why: input.why,
    sources: input.sources,
    mode: "daily",
    categoryId: "daily_retro",
    platforms: ["instagram", "facebook"],
    suggestedDate: input.day >= ctx.today ? input.day : ctx.today,
    briefDraft: {
      mode: "daily",
      categoryId: "daily_retro",
      fields: {
        subject: input.subject,
        period: ago(input.years).toLowerCase(),
        ...(input.event ? { event: eventLabel(input.event) } : {}),
      },
    },
    signals: {
      urgency: clamp(30 - 5 * Math.abs(input.diff), 0, 40),
      gap: 5,
      importance: input.titleFight ? 14 : 10,
      balance: 4,
      freshness: 3,
    },
  };
}

export const anniversary: Generator = (ctx) => {
  const out: Candidate[] = [];
  const byId = (id: string) => ctx.fighters.find((f) => f.id === id);
  for (const p of ctx.publications) {
    if (!RESULT_CATEGORIES.has(p.categoryId)) continue;
    const a = anniversaryOf(ctx, p.day);
    if (!a) continue;
    const fighters = p.fighterIds.map(byId).filter((f): f is Fighter => Boolean(f));
    const event = ctx.events.find((e) => e.id === p.eventId);
    const what = getCategory(p.categoryId)?.label ?? "Résultat";
    const names = frenchList(fighters.map(fighterName));
    const title = `${ago(a.years)} : ${what}${names ? `, ${names}` : ""}${event ? ` (${eventLabel(event)})` : ""}`;
    out.push(
      retro(ctx, {
        key: p.id,
        title,
        why: `Post de résultat publié il y a ${a.years === 1 ? "un an" : `${a.years} ans`}, à revoir dans la bibliothèque.`,
        sources: [
          publicationSource(p),
          ...fighters.map(fighterSource),
          ...(event ? [eventSource(event)] : []),
        ],
        ...a,
        subject: names || what,
        event,
        titleFight: TITLE_CATEGORIES.has(p.categoryId),
      }),
    );
  }
  for (const fighter of ctx.fighters) {
    fighter.fightHistory.forEach((fight, index) => {
      if (fight.result !== "W" || !(fight.eventId || FINISH.test(fight.method ?? ""))) return;
      const a = anniversaryOf(ctx, fight.date.slice(0, 10));
      if (!a) return;
      const event = ctx.events.find((e) => e.id === fight.eventId);
      const name = fighterName(fighter);
      const how = fight.method ? ` (${fight.method})` : "";
      out.push(
        retro(ctx, {
          key: `${fighter.id}:${index}`,
          title: `${ago(a.years)} : victoire de ${name} contre ${fight.opponent}${how}`,
          why: `Victoire inscrite dans l'historique de la fiche de ${name}.`,
          sources: [fighterSource(fighter), ...(event ? [eventSource(event)] : [])],
          ...a,
          subject: name,
          event,
          titleFight: false,
        }),
      );
    });
  }
  return out
    .sort(
      (x, y) =>
        y.signals.urgency + y.signals.importance - (x.signals.urgency + x.signals.importance),
    )
    .slice(0, ANNIVERSARY_MAX);
};
