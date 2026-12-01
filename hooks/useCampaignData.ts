"use client";

import { useLiveQuery } from "dexie-react-hooks";
import type { CalendarItem, Campaign } from "@/types/v2";
import type {
  Fighter,
  Generation,
  HashtagGroup,
  HexEvent,
  Settings,
  Wording,
} from "@/types/domain";
import { useRepository } from "./useRepository";

export interface CampaignData {
  campaigns: Campaign[];
  fighters: Fighter[];
  events: HexEvent[];
  calendarItems: CalendarItem[];
  groups: HashtagGroup[];
  settings: Settings;
}

/** Données des écrans Campagnes, en direct. `undefined` : chargement. */
export function useCampaignData(): CampaignData | undefined {
  const repository = useRepository();
  return useLiveQuery(async () => {
    if (!repository) return undefined;
    const [campaigns, fighters, events, calendarItems, groups, settings] = await Promise.all([
      repository.campaigns.list({ orderBy: "createdAt", reverse: true }),
      repository.fighters.list(),
      repository.events.list(),
      repository.calendarItems.list(),
      repository.hashtagGroups.list(),
      repository.getSettings(),
    ]);
    return { campaigns, fighters, events, calendarItems, groups, settings };
  }, [repository]);
}

/** Source d'une campagne à créer : génération ou wording, lus à la demande. */
export function useSourceRecord(kind: string | undefined, id: string | undefined) {
  const repository = useRepository();
  return useLiveQuery(async (): Promise<Generation | Wording | null | undefined> => {
    if (!repository || !id) return undefined;
    if (kind === "generation") return (await repository.generations.get(id)) ?? null;
    if (kind === "wording") return (await repository.wordings.get(id)) ?? null;
    return null;
  }, [repository, kind, id]);
}
