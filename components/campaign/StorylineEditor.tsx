"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { FrenchTextField } from "@/components/french/FrenchTextField";
import { FormGroup } from "@/components/ui/form-group";
import { Input } from "@/components/ui/input";
import type { AngleProposal } from "@/lib/campaign/angles";
import { factHref, type CampaignFact } from "@/lib/campaign/facts";
import { draftFromProposal, type StorylineDraft } from "@/lib/campaign/storyline";
import { cn } from "@/lib/utils";

/**
 * Storyline (section 8.3) : faits des fiches, trois angles proposés, phrase d'angle, tagline,
 * mots-clés, à éviter, hashtag de campagne facultatif.
 */
export function StorylineEditor({
  facts,
  proposals,
  draft,
  errors,
  onChange,
}: {
  facts: readonly CampaignFact[];
  proposals: readonly AngleProposal[];
  draft: StorylineDraft;
  errors: Record<string, string>;
  onChange: (draft: StorylineDraft) => void;
}) {
  const set = (patch: Partial<StorylineDraft>) => onChange({ ...draft, ...patch });
  return (
    <div className="flex flex-col gap-6">
      <FormGroup
        title="Faits disponibles"
        footer="Uniquement ce que contiennent les fiches. Touchez un fait pour ouvrir sa fiche."
      >
        {facts.length === 0 ? (
          <p className="text-subheadline text-muted-foreground">
            Fiches peu renseignées : aucun fait exploitable.
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5" data-testid="campaign-facts">
            {facts.map((fact, i) => (
              <li key={`${fact.sourceRef}-${i}`} className="text-subheadline">
                <Link href={factHref(fact.sourceRef)} className="hover:underline">
                  <span className="text-muted-foreground">{fact.label} : </span>
                  {fact.value}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </FormGroup>

      <section aria-labelledby="angles-titre" className="flex flex-col gap-1.5">
        <h2
          id="angles-titre"
          className="px-4 text-footnote tracking-wide text-muted-foreground uppercase"
        >
          Angles proposés
        </h2>
        <div role="radiogroup" aria-label="Angles proposés" className="flex flex-col gap-2">
          {proposals.map((p) => {
            const selected = draft.angleType === p.type;
            return (
              <button
                key={p.type}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange(draftFromProposal(p, draft))}
                className={cn(
                  "flex cursor-pointer flex-col gap-1 rounded-xl border bg-surface p-4 text-left accent-transition md:rounded-lg",
                  selected
                    ? "border-label-2 bg-fill"
                    : "border-transparent hover:bg-fill/60 md:border-separator",
                )}
              >
                <span className="flex items-center justify-between gap-2 text-headline">
                  {p.label}
                  {selected ? <Check className="size-4 text-label" aria-hidden="true" /> : null}
                </span>
                {p.angle ? (
                  <span className="text-subheadline">{p.angle}</span>
                ) : (
                  <span className="text-subheadline text-muted-foreground">
                    Aucun signal dans les fiches : écrivez votre angle.
                  </span>
                )}
                {p.facts.length ? (
                  <span className="text-footnote text-muted-foreground">
                    Repose sur : {p.facts.map((f) => `${f.label} (${f.value})`).join(" · ")}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      <FormGroup
        title="Storyline"
        footer="L'angle et la tagline entrent dans chaque texte de la campagne. Ils ne doivent contenir que des faits des fiches."
      >
        <label className="flex flex-col gap-1 text-footnote text-muted-foreground">
          Angle (une phrase)
          <FrenchTextField
            value={draft.angle}
            onValueChange={(angle) => set({ angle })}
            aria-label="Angle de la campagne"
            rows={2}
            aria-invalid={Boolean(errors.angle)}
          />
          {errors.angle ? <span className="text-danger">{errors.angle}</span> : null}
        </label>
        <label className="flex flex-col gap-1 text-footnote text-muted-foreground">
          Tagline, fil rouge (facultatif)
          <Input
            value={draft.tagline}
            onChange={(e) => set({ tagline: e.target.value })}
            aria-invalid={Boolean(errors.tagline)}
            placeholder="Une seule ceinture."
          />
          {errors.tagline ? <span className="text-danger">{errors.tagline}</span> : null}
        </label>
        <label className="flex flex-col gap-1 text-footnote text-muted-foreground">
          Mots-clés de campagne (séparés par des virgules)
          <Input
            value={draft.keywords}
            onChange={(e) => set({ keywords: e.target.value })}
            placeholder="ceinture, trajectoire"
          />
        </label>
        <label className="flex flex-col gap-1 text-footnote text-muted-foreground">
          À éviter (angles ou mots)
          <Input
            value={draft.avoid}
            onChange={(e) => set({ avoid: e.target.value })}
            placeholder="revanche, choc des titans"
          />
        </label>
        <label className="flex flex-col gap-1 text-footnote text-muted-foreground">
          Hashtag de campagne (facultatif)
          <Input
            value={draft.hashtag}
            onChange={(e) => set({ hashtag: e.target.value })}
            aria-invalid={Boolean(errors.hashtag)}
            placeholder="#DupontMartin"
          />
          {errors.hashtag ? <span className="text-danger">{errors.hashtag}</span> : null}
        </label>
      </FormGroup>
    </div>
  );
}
