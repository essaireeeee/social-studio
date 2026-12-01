/**
 * `news_mention` : article récent d'un flux configuré qui cite un combattant (nom complet ou
 * surnom) ou un événement de la base. Titre et lien seulement : les faits de l'article restent
 * à vérifier par le CM et n'entrent pas dans le brief (règle 1.4).
 */
import { frenchList } from "@/lib/generation/native/context";
import type { Fighter, HexEvent } from "@/types/domain";
import { clamp, eventDay, eventLabel, fighterName } from "../context";
import { EVENT_HORIZON_DAYS, NEWS_MAX_AGE_DAYS } from "../rules";
import { eventSource, fighterSource, newsSource } from "../sources";
import type { Candidate, Generator } from "../types";

export const newsMention: Generator = (ctx) => {
  const out: Candidate[] = [];
  const nowMs = ctx.now.getTime();
  for (const item of ctx.newsItems) {
    const age = (nowMs - new Date(item.publishedAt ?? item.fetchedAt).getTime()) / 86_400_000;
    if (age > NEWS_MAX_AGE_DAYS) continue;
    const fighters = item.matchedFighterIds
      .map((id) => ctx.fighters.find((f) => f.id === id))
      .filter((f): f is Fighter => Boolean(f));
    const events = item.matchedEventIds
      .map((id) => ctx.events.find((e) => e.id === id))
      .filter((e): e is HexEvent => Boolean(e));
    if (!fighters.length && !events.length) continue;
    const source = ctx.newsSources.find((s) => s.id === item.sourceId);
    const who = frenchList([...fighters.map(fighterName), ...events.map(eventLabel)]);
    // Combattant d'une fight card à venir : relais plus utile.
    const onCard = ctx.events.some((e) => {
      const day = eventDay(e);
      if (!day || day < ctx.today) return false;
      const left = (Date.parse(day) - Date.parse(ctx.today)) / 86_400_000;
      return (
        left <= EVENT_HORIZON_DAYS &&
        e.fightCard.some((f) =>
          fighters.some((x) => x.id === f.fighterAId || x.id === f.fighterBId),
        )
      );
    });
    out.push({
      kind: "news_mention",
      dedupeKey: `news_mention:${item.id}`,
      title: `Relais presse possible : ${who}`,
      why: `${source?.name ?? "Un média"} cite ${who} : relais presse possible. Faits à vérifier dans l'article avant de rédiger.`,
      sources: [newsSource(item), ...fighters.map(fighterSource), ...events.map(eventSource)],
      mode: "daily",
      categoryId: "media_press",
      platforms: ["instagram", "facebook"],
      suggestedDate: ctx.today,
      briefDraft: {
        mode: "daily",
        categoryId: "media_press",
        fields: {
          person: frenchList(fighters.map(fighterName)) || who,
          ...(source ? { media: source.name } : {}),
          link: item.url,
        },
      },
      signals: {
        urgency: clamp(20 - 2 * age, 0, 40),
        gap: 8,
        importance: onCard ? 14 : 8,
        balance: 2,
        freshness: age < 1 ? 5 : age < 3 ? 3 : 1,
      },
    });
  }
  return out;
};
