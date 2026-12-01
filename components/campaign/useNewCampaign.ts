"use client";

import { useMemo } from "react";
import { useCampaignData, useSourceRecord } from "@/hooks/useCampaignData";
import { proposeAngles } from "@/lib/campaign/angles";
import {
  sourceFromFight,
  sourceFromGeneration,
  sourceFromWording,
  type CampaignSource,
} from "@/lib/campaign/campaign";
import { collectFacts } from "@/lib/campaign/facts";
import type { Generation, Wording } from "@/types/domain";

/** `fight:<événement>:<index>`, `generation:<id>`, `wording:<id>`. */
export function parseSourceParam(value: string | null) {
  const [kind, id, index] = (value ?? "").split(":");
  return { kind, id, index: index === undefined ? undefined : Number(index) };
}

/** Source, faits et angles d'une campagne à créer. `undefined` : chargement. */
export function useNewCampaign(param: string | null, today: string | undefined) {
  const data = useCampaignData();
  const { kind, id, index } = parseSourceParam(param);
  const record = useSourceRecord(kind, id);
  return useMemo(() => {
    if (!data || !today || (kind !== "fight" && record === undefined)) return undefined;
    let source: CampaignSource | undefined;
    if (kind === "fight") {
      const event = data.events.find((e) => e.id === id);
      source =
        event && index !== undefined ? sourceFromFight(event, index, data.fighters) : undefined;
    } else if (kind === "generation" && record) {
      source = sourceFromGeneration(record as Generation, data.fighters, data.events);
    } else if (kind === "wording" && record) {
      source = sourceFromWording(record as Wording, data.fighters, data.events);
    }
    if (!source) return { data, source: undefined, facts: [], proposals: [] };
    const facts = collectFacts({
      fighters: source.fighters,
      event: source.event,
      cardPosition: source.cardPosition,
      titleFight: source.titleFight,
      today,
    });
    const proposals = proposeAngles(source.fighters, facts, {
      titleFight: source.titleFight,
      city: source.event?.city,
    });
    return { data, source, facts, proposals };
  }, [data, record, kind, id, index, today]);
}
