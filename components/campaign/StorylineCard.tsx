"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useRepository } from "@/hooks/useRepository";
import { setCampaignHashtag } from "@/lib/campaign/actions";
import type { AngleProposal } from "@/lib/campaign/angles";
import type { CampaignFact } from "@/lib/campaign/facts";
import { ANGLE_LABELS } from "@/lib/campaign/labels";
import {
  draftFromStoryline,
  storylineErrors,
  storylineFromDraft,
  type StorylineDraft,
} from "@/lib/campaign/storyline";
import { toast } from "@/stores/toast.store";
import type { HashtagGroup } from "@/types/domain";
import type { Campaign } from "@/types/v2";
import { StorylineEditor } from "./StorylineEditor";

/** Carte Storyline (section 8.6) : modifiable ; une modification demande une nouvelle validation. */
export function StorylineCard({
  campaign,
  group,
  facts,
  proposals,
}: {
  campaign: Campaign;
  group?: HashtagGroup;
  facts: readonly CampaignFact[];
  proposals: readonly AngleProposal[];
}) {
  const repository = useRepository();
  const [draft, setDraft] = useState<StorylineDraft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { storyline } = campaign;
  const hashtag = group?.tags[0] ?? "";

  const save = async () => {
    if (!draft || !repository) return;
    const found = storylineErrors(draft);
    setErrors(found);
    if (Object.keys(found).length) return;
    const now = new Date();
    const next = {
      ...campaign,
      storyline: storylineFromDraft(draft, true),
      updatedAt: now.toISOString(),
    };
    await repository.campaigns.put(next);
    if (draft.hashtag.trim() !== hashtag)
      await setCampaignHashtag(repository, next, draft.hashtag, now);
    setDraft(null);
    toast("Storyline validé : il s'applique aux prochaines rédactions.", "success");
  };

  if (draft) {
    return (
      <section aria-label="Modifier le storyline" className="flex flex-col gap-4">
        <StorylineEditor
          facts={facts}
          proposals={proposals}
          draft={draft}
          errors={errors}
          onChange={setDraft}
        />
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => void save()}>
            Valider le storyline
          </Button>
          <Button variant="secondary" onClick={() => setDraft(null)}>
            Annuler
          </Button>
        </div>
      </section>
    );
  }
  return (
    <section
      aria-label="Storyline"
      className="flex flex-col gap-2 rounded-xl bg-surface p-4 md:rounded-lg md:border md:border-separator"
      data-testid="storyline-card"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-footnote font-semibold tracking-wide text-muted-foreground uppercase">
          Storyline · {ANGLE_LABELS[storyline.angleType]}
        </h2>
        {storyline.validated ? (
          <Badge variant="success">Validé</Badge>
        ) : (
          <Badge variant="warning">À valider</Badge>
        )}
      </div>
      <p className="text-headline">{storyline.angle}</p>
      {storyline.tagline ? (
        <p className="text-subheadline">Fil rouge : « {storyline.tagline} »</p>
      ) : null}
      {storyline.keywords.length ? (
        <p className="text-footnote text-muted-foreground">
          Mots-clés : {storyline.keywords.join(", ")}
        </p>
      ) : null}
      {storyline.avoid.length ? (
        <p className="text-footnote text-muted-foreground">
          À éviter : {storyline.avoid.join(", ")}
        </p>
      ) : null}
      {hashtag ? (
        <p className="text-footnote text-muted-foreground">Hashtag de campagne : {hashtag}</p>
      ) : null}
      {storyline.keyFacts.length ? (
        <p className="text-footnote text-muted-foreground">
          Repose sur : {storyline.keyFacts.map((f) => `${f.label} (${f.value})`).join(" · ")}
        </p>
      ) : null}
      <Button
        variant="secondary"
        size="sm"
        className="self-start"
        onClick={() => setDraft(draftFromStoryline(storyline, hashtag))}
      >
        Modifier le storyline
      </Button>
    </section>
  );
}
