/**
 * Faits disponibles pour une campagne (section 8.3) : uniquement ce que contiennent les
 * fiches combattants et événement, chaque fait avec sa source (`sourceRef`, cliquable vers
 * la fiche). Rien n'est déduit au-delà des calculs explicites (série, écart de combats).
 * Logique pure.
 */
import { normalizeText } from "@/lib/editorial/text-utils";
import { formatDate } from "@/lib/format";
import { eventLabelOf } from "@/lib/generation/native/context";
import { fighterName } from "@/lib/studio/fighter-search";
import type { Fighter, HexEvent } from "@/types/domain";

export type FactKind =
  | "record"
  | "streak"
  | "last_loss"
  | "club"
  | "nationality"
  | "weight_class"
  | "champion"
  | "title_fight"
  | "position"
  | "previous_meeting"
  | "home"
  | "experience"
  | "prospect"
  | "style"
  | "event";

export interface CampaignFact {
  kind: FactKind;
  label: string;
  value: string;
  /** `fighter:<id>` ou `event:<id>` : la fiche d'où vient le fait. */
  sourceRef: string;
  fighterId?: string;
  /** Valeur numérique utile aux règles (série, nombre de combats). */
  amount?: number;
}

export interface FactInput {
  fighters: readonly Fighter[];
  event?: HexEvent;
  cardPosition: "main" | "co-main" | "card" | "prelim";
  titleFight: boolean;
  today: string;
}

const STRIKER = /\b(frappeur|striker|boxeur|kickboxeur|pieds[- ]poings|muay)\b/i;
const GRAPPLER = /\b(lutteur|grappler|lutte|jiu[- ]jitsu|jjb|soumission|sol)\b/i;
const CHAMPION = /(?<!ancien |ex-|ex )\bchampion(ne)?\b/i;
const PROSPECT = /\bprospect\b/i;

const notesOf = (f: Fighter) =>
  [f.editorialNotes, f.internalNotes, f.bio].filter(Boolean).join(" ");
const fightsOf = (f: Fighter) =>
  f.record
    ? f.record.wins + f.record.losses + f.record.draws + (f.record.nc ?? 0)
    : f.fightHistory.length;
const byDateDesc = (f: Fighter) => [...f.fightHistory].sort((a, b) => b.date.localeCompare(a.date));

/** Victoires consécutives depuis le dernier combat saisi. */
export function winStreak(f: Fighter): number {
  let streak = 0;
  for (const fight of byDateDesc(f)) {
    if (fight.result !== "W") break;
    streak += 1;
  }
  return streak;
}

const sameName = (a: string, b: string) => normalizeText(a) === normalizeText(b);

export function collectFacts({
  fighters,
  event,
  cardPosition,
  titleFight,
  today,
}: FactInput): CampaignFact[] {
  const facts: CampaignFact[] = [];
  const add = (fact: CampaignFact) => facts.push(fact);
  for (const f of fighters) {
    const name = fighterName(f);
    const ref = `fighter:${f.id}`;
    const base = { sourceRef: ref, fighterId: f.id };
    if (f.record) {
      const { wins, losses, draws } = f.record;
      add({
        ...base,
        kind: "record",
        label: `Palmarès de ${name}`,
        value: `${wins}-${losses}-${draws} (au ${formatDate(f.record.asOf)})`,
        amount: fightsOf(f),
      });
    }
    const streak = winStreak(f);
    if (streak >= 2)
      add({
        ...base,
        kind: "streak",
        label: `Série de ${name}`,
        value: `${streak} victoires de suite (historique saisi)`,
        amount: streak,
      });
    const last = byDateDesc(f)[0];
    if (last?.result === "L" && last.date <= today) {
      add({
        ...base,
        kind: "last_loss",
        label: `Dernier combat de ${name}`,
        value: `défaite contre ${last.opponent} le ${formatDate(last.date)}`,
      });
    }
    if (f.club) add({ ...base, kind: "club", label: `Club de ${name}`, value: f.club });
    if (f.nationality)
      add({ ...base, kind: "nationality", label: `Nationalité de ${name}`, value: f.nationality });
    if (f.weightClass)
      add({ ...base, kind: "weight_class", label: `Catégorie de ${name}`, value: f.weightClass });
    const notes = notesOf(f);
    if (CHAMPION.test(notes))
      add({
        ...base,
        kind: "champion",
        label: `${name}`,
        value: "champion en titre (d'après sa fiche)",
      });
    if (PROSPECT.test(notes))
      add({
        ...base,
        kind: "prospect",
        label: `${name}`,
        value: "présenté comme prospect (d'après sa fiche)",
      });
    const style = STRIKER.test(notes) ? "frappeur" : GRAPPLER.test(notes) ? "lutteur" : undefined;
    if (style) add({ ...base, kind: "style", label: `Style de ${name}`, value: style });
    if (event?.city) {
      const city = normalizeText(event.city);
      const home = [f.club, notes].some((text) => text && normalizeText(text).includes(city));
      if (home)
        add({
          ...base,
          kind: "home",
          label: `${name}`,
          value: `combat à domicile, à ${event.city}`,
        });
    }
    add({
      ...base,
      kind: "experience",
      label: `Expérience de ${name}`,
      value: `${fightsOf(f)} combat${fightsOf(f) > 1 ? "s" : ""} saisis`,
      amount: fightsOf(f),
    });
  }
  // Précédent affrontement entre les deux, s'il est dans un historique.
  const [a, b] = fighters;
  if (a && b) {
    const meeting =
      a.fightHistory.find((x) => sameName(x.opponent, fighterName(b))) ??
      b.fightHistory.find((x) => sameName(x.opponent, fighterName(a)));
    if (meeting) {
      add({
        kind: "previous_meeting",
        label: `${fighterName(a)} et ${fighterName(b)}`,
        value: `déjà opposés le ${formatDate(meeting.date)}`,
        sourceRef: `fighter:${a.fightHistory.includes(meeting) ? a.id : b.id}`,
      });
    }
  }
  if (event) {
    const ref = `event:${event.id}`;
    add({
      kind: "event",
      label: "Événement",
      value: eventLabelOf(event.name, event.number),
      sourceRef: ref,
    });
    if (event.date)
      add({
        kind: "event",
        label: "Date de l'événement",
        value: formatDate(event.date),
        sourceRef: ref,
      });
    if (event.venue || event.city)
      add({
        kind: "event",
        label: "Lieu",
        value: [event.venue, event.city].filter(Boolean).join(", "),
        sourceRef: ref,
      });
  }
  if (titleFight)
    add({
      kind: "title_fight",
      label: "Enjeu",
      value: "combat pour un titre",
      sourceRef: event ? `event:${event.id}` : `fighter:${a?.id ?? "?"}`,
    });
  if (cardPosition === "main" || cardPosition === "co-main") {
    add({
      kind: "position",
      label: "Position",
      value: cardPosition === "main" ? "combat principal de la soirée" : "co-main event",
      sourceRef: event ? `event:${event.id}` : `fighter:${a?.id ?? "?"}`,
    });
  }
  return facts;
}

/** Lien vers la fiche d'un fait. */
export function factHref(sourceRef: string): string {
  const [type, id] = sourceRef.split(":");
  return type === "event" ? `/events?id=${id}` : `/fighters?id=${id}`;
}
