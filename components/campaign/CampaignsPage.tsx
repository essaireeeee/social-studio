"use client";

import { Megaphone, Plus } from "lucide-react";
import { useState } from "react";
import { LargeTitle } from "@/components/layout/ScreenTitle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Cell, GroupedSection } from "@/components/ui/grouped-list";
import { EmptyState } from "@/components/ui/empty-state";
import { Fab } from "@/components/ui/fab";
import { Skeleton } from "@/components/ui/skeleton";
import { useCampaignData } from "@/hooks/useCampaignData";
import { progress } from "@/lib/campaign/campaign";
import { CAMPAIGN_STATUS_LABELS, INTENSITY_LABELS } from "@/lib/campaign/labels";
import { formatDate } from "@/lib/format";
import { SourcePickerSheet } from "./SourcePickerSheet";

/** Campagnes (section 8.6) : une campagne par combat annoncé. */
export function CampaignsPage() {
  const data = useCampaignData();
  const [picking, setPicking] = useState(false);
  const published = new Set(
    data?.calendarItems.filter((i) => i.status === "published").map((i) => i.id),
  );

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 pt-3 pb-24 sm:px-6 md:pb-10">
      <header className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <LargeTitle>Campagnes</LargeTitle>
          <p className="text-subheadline text-muted-foreground">
            Une stratégie datée par combat, cohérente avec son storyline, que vous ajustez puis
            envoyez dans le calendrier.
          </p>
        </div>
        <Button className="hidden md:inline-flex" onClick={() => setPicking(true)}>
          <Plus aria-hidden="true" /> Nouvelle campagne
        </Button>
      </header>
      {!data ? (
        <Skeleton className="h-48 rounded-xl" />
      ) : data.campaigns.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="Aucune campagne"
          description="Créez-la depuis une annonce de combat validée dans le Studio, depuis la fight card d'un événement, ou ici."
          action={
            <Button variant="secondary" onClick={() => setPicking(true)}>
              Nouvelle campagne
            </Button>
          }
        />
      ) : (
        <GroupedSection
          id="campagnes"
          header={`${data.campaigns.length} campagne${data.campaigns.length > 1 ? "s" : ""}`}
        >
          {data.campaigns.map((c) => {
            const event = data.events.find((e) => e.id === c.eventId);
            const p = progress(c, published);
            return (
              <Cell
                key={c.id}
                href={`/campaigns/view?id=${c.id}`}
                title={c.name}
                subtitle={`${p.published} / ${p.total} étapes publiées · ${INTENSITY_LABELS[c.intensity]}${event?.date ? ` · ${formatDate(event.date)}` : ""}`}
                value={
                  <Badge variant={c.status === "active" ? "success" : "neutral"}>
                    {CAMPAIGN_STATUS_LABELS[c.status]}
                  </Badge>
                }
              />
            );
          })}
        </GroupedSection>
      )}
      <Fab onClick={() => setPicking(true)} label="Nouvelle campagne" />
      {picking && data ? (
        <SourcePickerSheet
          events={data.events}
          fighters={data.fighters}
          onClose={() => setPicking(false)}
        />
      ) : null}
    </div>
  );
}
