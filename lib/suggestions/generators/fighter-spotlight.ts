/**
 * `fighter_spotlight` : combattant de la fight card d'un événement à venir, sans post sur lui
 * depuis au moins 21 jours et sans post prévu. « Combat dans 12 jours. Aucun post sur Jean
 * Dupont depuis 41 jours. »
 */
import {
  clamp,
  eventLabel,
  fighterName,
  freshness,
  inDays,
  lastPublication,
  plannedBetween,
  since,
  until,
  upcomingEvents,
} from "../context";
import { EVENT_HORIZON_DAYS, SPOTLIGHT_MIN_GAP } from "../rules";
import { eventSource, fighterSource, publicationSource } from "../sources";
import type { Candidate, Generator } from "../types";

const POSITION_WEIGHT = { main: 16, "co-main": 12, card: 8, prelim: 5 } as const;

export const fighterSpotlight: Generator = (ctx) => {
  const out: Candidate[] = [];
  for (const { event, day } of upcomingEvents(ctx, EVENT_HORIZON_DAYS)) {
    const daysLeft = until(ctx, day);
    for (const fight of event.fightCard) {
      for (const fighterId of [fight.fighterAId, fight.fighterBId]) {
        const fighter = ctx.fighters.find((f) => f.id === fighterId);
        if (!fighter) continue;
        const name = fighterName(fighter);
        const last = lastPublication(ctx, (p) => p.fighterIds.includes(fighter.id));
        const gap = last ? since(ctx, last.day) : undefined;
        if (gap !== undefined && gap < SPOTLIGHT_MIN_GAP) continue;
        const planned = plannedBetween(ctx, ctx.today, day, (i) =>
          i.fighterIds.includes(fighter.id),
        );
        if (planned.length) continue;

        const label = eventLabel(event);
        out.push({
          kind: "fighter_spotlight",
          dedupeKey: `fighter_spotlight:${fighter.id}:${event.id}`,
          title: `Présenter ${name} avant ${label}`,
          why: `Combat ${inDays(daysLeft)}. ${
            gap === undefined
              ? `Aucun post enregistré sur ${name}.`
              : `Aucun post sur ${name} depuis ${gap} jours.`
          }`,
          sources: [
            fighterSource(fighter),
            eventSource(event),
            ...(last ? [publicationSource(last)] : []),
          ],
          mode: "daily",
          categoryId: "daily_fighter_intro",
          platforms: ["instagram", "facebook"],
          suggestedDate: ctx.today,
          briefDraft: {
            mode: "daily",
            categoryId: "daily_fighter_intro",
            fields: { fighter: name, event: label },
          },
          signals: {
            urgency: clamp(40 * (1 - daysLeft / EVENT_HORIZON_DAYS), 0, 40),
            gap: gap === undefined ? 25 : clamp((25 * gap) / 60, 0, 25),
            importance: clamp(POSITION_WEIGHT[fight.position] + (fight.title ? 4 : 0), 0, 20),
            balance: 0,
            freshness: freshness(fighter.updatedAt, ctx.now),
          },
        });
      }
    }
  }
  return out;
};
