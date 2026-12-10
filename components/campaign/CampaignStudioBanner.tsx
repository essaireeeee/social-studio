"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { Megaphone, X } from "lucide-react";
import Link from "next/link";
import { useRepository } from "@/hooks/useRepository";
import { useStudioStore } from "@/stores/studio.store";

/**
 * Bandeau du Studio quand le brief vient d'une étape de campagne (section 8.5) : le storyline
 * validé s'applique à la génération.
 */
export function CampaignStudioBanner() {
  const repository = useRepository();
  const ref = useStudioStore((s) => s.drafts[s.mode].campaign);
  const campaign = useLiveQuery(
    async () => (repository && ref ? await repository.campaigns.get(ref.campaignId) : undefined),
    [repository, ref?.campaignId],
  );
  if (!ref || !campaign) return null;
  const step = campaign.steps.find((s) => s.id === ref.stepId);
  const detach = () =>
    useStudioStore.getState().updateDraft((draft) => ({ ...draft, campaign: undefined }));
  return (
    <div
      className="flex items-start gap-2 rounded-lg border border-separator bg-fill/40 px-3 py-2 text-subheadline"
      data-testid="campaign-banner"
    >
      <Megaphone className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <p className="min-w-0 flex-1">
        <span className="font-semibold">Campagne :</span>{" "}
        <Link href={`/campaigns/view?id=${campaign.id}`} className="underline">
          {campaign.name}
        </Link>
        {step ? ` · ${step.title}` : ""}
        <br />
        <span className="text-footnote text-muted-foreground">
          {campaign.storyline.validated
            ? "Angle, tagline et mots-clés du storyline s'appliquent à cette rédaction."
            : "Storyline à valider : il ne s'applique pas encore."}
        </span>
      </p>
      <button
        type="button"
        onClick={detach}
        aria-label="Ne plus rattacher ce brief à la campagne"
        className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-fill pointer-coarse:size-11"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
