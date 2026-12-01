/** Brouillon de storyline (formulaire) : conversion et contrôle. Logique pure. */
import type { Storyline, StorylineAngleType } from "@/types/v2";
import type { AngleProposal } from "./angles";
import type { CampaignFact } from "./facts";

export interface StorylineDraft {
  angleType: StorylineAngleType;
  angle: string;
  tagline: string;
  /** Mots séparés par des virgules. */
  keywords: string;
  avoid: string;
  hashtag: string;
  keyFacts: Storyline["keyFacts"];
}

const list = (value: string) => [
  ...new Set(
    value
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean),
  ),
];

export const factsOf = (facts: readonly CampaignFact[]): Storyline["keyFacts"] =>
  facts.map(({ label, value, sourceRef }) => ({ label, value, sourceRef }));

export function draftFromProposal(
  proposal: AngleProposal,
  previous?: StorylineDraft,
): StorylineDraft {
  return {
    angleType: proposal.type,
    angle: proposal.angle,
    tagline: previous?.tagline ?? "",
    keywords: previous?.keywords ?? "",
    avoid: previous?.avoid ?? "",
    hashtag: previous?.hashtag ?? "",
    keyFacts: factsOf(proposal.facts),
  };
}

export function draftFromStoryline(storyline: Storyline, hashtag = ""): StorylineDraft {
  return {
    angleType: storyline.angleType,
    angle: storyline.angle,
    tagline: storyline.tagline ?? "",
    keywords: storyline.keywords.join(", "),
    avoid: storyline.avoid.join(", "),
    hashtag,
    keyFacts: storyline.keyFacts,
  };
}

export function storylineErrors(draft: StorylineDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!draft.angle.trim()) errors.angle = "Écrivez l'angle de la campagne, en une phrase.";
  else if (draft.angle.trim().length > 300) errors.angle = "300 caractères au maximum.";
  if (draft.tagline.trim().length > 120) errors.tagline = "120 caractères au maximum.";
  if (draft.hashtag.trim() && !/^#?[\p{L}\p{N}_]+$/u.test(draft.hashtag.trim()))
    errors.hashtag = "Un seul hashtag : lettres, chiffres et _.";
  return errors;
}

export function storylineFromDraft(draft: StorylineDraft, validated: boolean): Storyline {
  return {
    angle: draft.angle.trim(),
    angleType: draft.angleType,
    keyFacts: draft.keyFacts,
    tagline: draft.tagline.trim() || undefined,
    keywords: list(draft.keywords),
    avoid: list(draft.avoid),
    validated,
  };
}
