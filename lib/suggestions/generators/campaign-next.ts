/**
 * `campaign_next` : étape de campagne acceptée ou planifiée, due dans les 3 jours et pas encore
 * rédigée (aucune génération liée à l'étape). « Étape "Présentation de B" prévue jeudi, pas
 * encore rédigée. »
 */
import { whenLabel } from "@/lib/calendar/labels";
import { stepDay } from "@/lib/campaign/planner";
import { clamp, until } from "../context";
import { CAMPAIGN_DUE_DAYS } from "../rules";
import { campaignSource, eventSource } from "../sources";
import type { Candidate, Generator } from "../types";

const POSITION_WEIGHT = { main: 16, "co-main": 12, card: 8, prelim: 6 } as const;

export const campaignNext: Generator = (ctx) => {
  const written = new Set(
    ctx.generations.map((g) => g.brief.campaign?.stepId).filter((id): id is string => !!id),
  );
  const out: Candidate[] = [];
  for (const campaign of ctx.campaigns) {
    if (campaign.status === "done" || campaign.status === "archived") continue;
    const event = ctx.events.find((e) => e.id === campaign.eventId);
    for (const step of campaign.steps) {
      if (step.status !== "accepted" && step.status !== "scheduled") continue;
      if (written.has(step.id)) continue;
      const day = stepDay(step, event, ctx.timeZone);
      if (!day) continue;
      const left = until(ctx, day);
      if (left < 0 || left > CAMPAIGN_DUE_DAYS) continue;
      out.push({
        kind: "campaign_next",
        dedupeKey: `campaign_next:${campaign.id}:${step.id}`,
        title: `Rédiger : ${step.title}`,
        why: `Étape « ${step.title} » prévue ${whenLabel(day, undefined, ctx.today)}, pas encore rédigée.`,
        sources: [campaignSource(campaign), ...(event ? [eventSource(event)] : [])],
        mode: step.mode,
        categoryId: step.categoryId,
        platforms: step.platforms,
        suggestedDate: day,
        briefDraft: {
          ...step.briefDraft,
          mode: step.mode,
          categoryId: step.categoryId,
          platform: step.platforms[0],
          campaign: { campaignId: campaign.id, stepId: step.id },
        },
        signals: {
          urgency: clamp(40 - 8 * left, 0, 40),
          gap: 15,
          importance: clamp(
            POSITION_WEIGHT[campaign.cardPosition] + (campaign.titleFight ? 4 : 0),
            0,
            20,
          ),
          balance: 0,
          freshness: 5,
        },
      });
    }
  }
  return out;
};
