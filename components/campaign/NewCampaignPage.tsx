"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LargeTitle } from "@/components/layout/ScreenTitle";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { useNow } from "@/hooks/useNow";
import { useRepository } from "@/hooks/useRepository";
import { busySlots, setCampaignHashtag } from "@/lib/campaign/actions";
import { buildCampaign, campaignName } from "@/lib/campaign/campaign";
import { INTENSITY_LABELS } from "@/lib/campaign/labels";
import {
  draftFromProposal,
  storylineErrors,
  storylineFromDraft,
  type StorylineDraft,
} from "@/lib/campaign/storyline";
import { todayKey } from "@/lib/calendar/time";
import { toast } from "@/stores/toast.store";
import { CampaignIntensitySchema, type CampaignIntensity } from "@/types/v2";
import { Swords } from "lucide-react";
import { StorylineEditor } from "./StorylineEditor";
import { useNewCampaign } from "./useNewCampaign";

/** Nouvelle campagne, étape 1 : le storyline (section 8.3). Le plan suit sur la fiche. */
export function NewCampaignPage() {
  const router = useRouter();
  const repository = useRepository();
  const now = useNow(60_000);
  const param = useSearchParams().get("source");
  const timeZone = "Europe/Paris";
  const state = useNewCampaign(param, now ? todayKey(now, timeZone) : undefined);
  const [draft, setDraft] = useState<StorylineDraft | null>(null);
  const [intensity, setIntensity] = useState<CampaignIntensity>("standard");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  if (!state) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 pt-3 sm:px-6">
        <LargeTitle>Nouvelle campagne</LargeTitle>
        <Skeleton className="mt-6 h-96 rounded-xl" />
      </div>
    );
  }
  const { data, source, facts, proposals } = state;
  if (!source) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 pt-3 sm:px-6">
        <LargeTitle>Nouvelle campagne</LargeTitle>
        <EmptyState
          icon={Swords}
          title="Combat introuvable"
          description="Les deux combattants doivent avoir une fiche. Vérifiez l'annonce ou la fight card, puis recommencez."
        />
      </div>
    );
  }
  const current = draft ?? draftFromProposal(proposals[0]!);
  const tz = data.settings.calendar.timeZone;

  const create = async () => {
    const found = storylineErrors(current);
    setErrors(found);
    if (Object.keys(found).length || !repository) return;
    setBusy(true);
    try {
      const date = new Date();
      const id = crypto.randomUUID();
      let campaign = buildCampaign(source, storylineFromDraft(current, true), intensity, {
        id,
        now: date,
        today: todayKey(date, tz),
        timeZone: tz,
        prefs: data.settings.calendar,
        busy: busySlots(data.calendarItems, data.campaigns, data.events, {
          timeZone: tz,
          eventId: source.event?.id,
        }),
        makeId: () => crypto.randomUUID(),
      });
      await repository.campaigns.put(campaign);
      if (current.hashtag.trim())
        campaign = await setCampaignHashtag(repository, campaign, current.hashtag, date);
      toast("Storyline validé : voici le plan de la campagne.", "success");
      router.replace(`/campaigns/view?id=${campaign.id}`);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Création impossible.", "danger");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 pt-3 pb-10 sm:px-6">
      <header className="flex flex-col gap-1">
        <LargeTitle>Nouvelle campagne</LargeTitle>
        <p className="text-subheadline text-muted-foreground">{campaignName(source)}</p>
      </header>
      <StorylineEditor
        facts={facts}
        proposals={proposals}
        draft={current}
        errors={errors}
        onChange={setDraft}
      />
      <div className="flex flex-col gap-2">
        <span className="px-4 text-footnote tracking-wide text-muted-foreground uppercase">
          Intensité
        </span>
        <Segmented
          label="Intensité"
          value={intensity}
          options={CampaignIntensitySchema.options.map((v) => ({
            value: v,
            label: INTENSITY_LABELS[v],
          }))}
          onChange={setIntensity}
        />
      </div>
      <Button size="lg" loading={busy} onClick={() => void create()}>
        Valider le storyline et préparer le plan
      </Button>
    </div>
  );
}
