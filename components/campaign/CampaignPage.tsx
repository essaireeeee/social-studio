"use client";

import { CalendarPlus, Download, FileSpreadsheet, Sparkles, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { LargeTitle } from "@/components/layout/ScreenTitle";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { useCampaignData } from "@/hooks/useCampaignData";
import { useNow } from "@/hooks/useNow";
import { isAddable } from "@/lib/campaign/actions";
import { proposeAngles } from "@/lib/campaign/angles";
import { progress } from "@/lib/campaign/campaign";
import { collectFacts } from "@/lib/campaign/facts";
import { CAMPAIGN_STATUS_LABELS, INTENSITY_LABELS } from "@/lib/campaign/labels";
import { todayKey } from "@/lib/calendar/time";
import { formatDate } from "@/lib/format";
import { CampaignIntensitySchema, type CampaignIntensity } from "@/types/v2";
import { Megaphone } from "lucide-react";
import { StepTimeline } from "./StepTimeline";
import { StorylineCard } from "./StorylineCard";
import { useCampaignActions } from "./useCampaignActions";

/** Écran d'une campagne (section 8.6) : storyline, frise des étapes, calendrier, exports. */
export function CampaignPage() {
  const id = useSearchParams().get("id");
  const data = useCampaignData();
  const now = useNow(60_000);
  const campaign = data?.campaigns.find((c) => c.id === id);
  const fighters = useMemo(
    () =>
      campaign && data
        ? campaign.fighterIds
            .map((fid) => data.fighters.find((f) => f.id === fid))
            .filter((f) => f !== undefined)
        : [],
    [campaign, data],
  );
  const event = data?.events.find((e) => e.id === campaign?.eventId);
  const facts = useMemo(
    () =>
      campaign && now
        ? collectFacts({
            fighters,
            event,
            cardPosition: campaign.cardPosition,
            titleFight: campaign.titleFight,
            today: todayKey(now, "Europe/Paris"),
          })
        : [],
    [campaign, fighters, event, now],
  );
  const actions = useCampaignActions(campaign, data, facts);
  const [pendingIntensity, setPendingIntensity] = useState<CampaignIntensity | null>(null);

  if (!data)
    return (
      <div className="mx-auto w-full max-w-3xl px-4 pt-3 sm:px-6">
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  if (!campaign) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 pt-3 sm:px-6">
        <EmptyState
          icon={Megaphone}
          title="Campagne introuvable"
          description="Elle a peut-être été supprimée."
          action={
            <Button variant="secondary" asChild>
              <Link href="/campaigns">Toutes les campagnes</Link>
            </Button>
          }
        />
      </div>
    );
  }
  const proposals =
    fighters.length === 2
      ? proposeAngles(fighters, facts, { titleFight: campaign.titleFight, city: event?.city })
      : [];
  const published = new Set(
    data.calendarItems.filter((i) => i.status === "published").map((i) => i.id),
  );
  const p = progress(campaign, published);
  // Plan natif accepté ou encore proposé, hors étapes retirées et propositions de l'IA.
  const addable = campaign.steps.filter((s) => isAddable(s, true)).length;
  const ai = data.settings.aiProvider !== "native";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 pt-3 pb-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <LargeTitle>{campaign.name}</LargeTitle>
        <p className="text-subheadline text-muted-foreground">
          {fighters.map((f) => `${f.firstName} ${f.lastName}`.trim()).join(" contre ")}
          {event?.date ? ` · ${formatDate(event.date)}` : ""}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={campaign.status === "active" ? "success" : "neutral"}>
            {CAMPAIGN_STATUS_LABELS[campaign.status]}
          </Badge>
          <span className="text-subheadline" data-testid="campaign-progress">
            {p.published} / {p.total} étapes publiées
          </span>
        </div>
        <Segmented
          label="Intensité"
          value={campaign.intensity}
          options={CampaignIntensitySchema.options.map((v) => ({
            value: v,
            label: INTENSITY_LABELS[v],
          }))}
          onChange={(value) => value !== campaign.intensity && setPendingIntensity(value)}
        />
      </header>

      {!event?.date ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-subheadline"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
          <p>
            Ajoutez la date de l&apos;événement pour programmer la campagne.{" "}
            {event ? (
              <Link href={`/events?id=${event.id}`} className="font-medium underline">
                Ouvrir la fiche
              </Link>
            ) : null}
          </p>
        </div>
      ) : null}

      <StorylineCard
        campaign={campaign}
        group={data.groups.find((g) => g.id === campaign.hashtagGroupId)}
        facts={facts}
        proposals={proposals}
      />

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void actions.addAll()} disabled={addable === 0}>
          <CalendarPlus aria-hidden="true" /> Tout ajouter au calendrier
          {addable ? ` (${addable})` : ""}
        </Button>
        <Button variant="secondary" onClick={() => void actions.exportIcs()}>
          <Download aria-hidden="true" /> Exporter (.ics)
        </Button>
        <Button variant="secondary" onClick={actions.exportCsv}>
          <FileSpreadsheet aria-hidden="true" /> Plan (CSV)
        </Button>
        {ai ? (
          <Button variant="secondary" onClick={() => void actions.enrich()}>
            <Sparkles aria-hidden="true" /> Enrichir avec l&apos;IA
          </Button>
        ) : null}
      </div>

      <StepTimeline
        campaign={campaign}
        event={event}
        timeZone={actions.timeZone}
        onStep={(step, patch) => void actions.setStep(step, patch)}
        onWrite={actions.write}
        onSchedule={(step) => void actions.addAll(step.id)}
      />

      <ActionSheet
        open={pendingIntensity !== null}
        onClose={() => setPendingIntensity(null)}
        title={`Passer en intensité ${pendingIntensity ? INTENSITY_LABELS[pendingIntensity].toLowerCase() : ""} ?`}
        description="Le plan est recalculé. Les étapes déjà au calendrier sont gardées ; les autres sont remplacées."
        actions={[
          {
            label: "Recalculer le plan",
            onSelect: () => pendingIntensity && void actions.changeIntensity(pendingIntensity),
          },
        ]}
      />
    </div>
  );
}
