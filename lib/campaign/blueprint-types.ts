/** Types des gabarits de plan de campagne (section 8.4). */
import type { Mode, MilestoneType, Platform } from "@/types/domain";
import type { CampaignPhase, ContentFormat, StepDependency } from "@/types/v2";

export type CardPosition = "main" | "co-main" | "card" | "prelim";

export type Anchor =
  | { kind: "announce"; offset: number }
  | { kind: "midpoint" }
  | { kind: "event"; offset: number }
  | { kind: "milestone"; milestone: MilestoneType };

export interface BlueprintNames {
  A: string;
  B: string;
}

export interface StepBlueprint {
  key: string;
  phase: CampaignPhase;
  anchor: Anchor;
  /** J-n indicatif, pour un plan relatif (événement sans date) ou un jalon non confirmé. */
  nominal: number;
  title: (n: BlueprintNames) => string;
  objective: (n: BlueprintNames) => string;
  format: ContentFormat;
  mode: Mode;
  categoryId: string;
  /** Combattant mis en avant (présentation, résultat préparé). */
  fighter?: "A" | "B";
  dependsOn?: StepDependency;
  /** Retirée en intensité légère. */
  optional?: boolean;
  /** Ajoutée en intensité forte. */
  intenseOnly?: boolean;
}

/** Plateformes proposées pour chaque format. */
export const PLATFORMS_BY_FORMAT: Record<ContentFormat, Platform[]> = {
  post: ["instagram", "facebook"],
  carousel: ["instagram", "facebook"],
  reel: ["instagram", "tiktok"],
  story: ["instagram"],
  video: ["instagram", "tiktok"],
  thread: ["x"],
};
