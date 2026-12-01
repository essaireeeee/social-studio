/** Libellés des campagnes (section 8). */
import type {
  CampaignIntensity,
  CampaignPhase,
  CampaignStatus,
  CampaignStepStatus,
  StorylineAngleType,
} from "@/types/v2";
export { ANGLE_LABELS } from "./angles";

export const PHASE_LABELS: Record<CampaignPhase, string> = {
  announce: "Annonce",
  build_up: "Montée en puissance",
  media: "Médias",
  fight_week: "Fight Week",
  fight_night: "Soir du combat",
  aftermath: "Après le combat",
};

export const INTENSITY_LABELS: Record<CampaignIntensity, string> = {
  light: "Légère",
  standard: "Standard",
  intense: "Intense",
};

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, string> = {
  draft: "Brouillon",
  active: "Active",
  done: "Terminée",
  archived: "Archivée",
};

export const STEP_STATUS_LABELS: Record<CampaignStepStatus, string> = {
  proposed: "Proposée",
  accepted: "Acceptée",
  scheduled: "Au calendrier",
  removed: "Retirée",
};

export const MILESTONE_LABELS = {
  weigh_in: "pesée",
  press_conference: "conférence de presse",
  open_workout: "entraînement public",
  media_day: "journée média",
  fight_result: "résultat du combat",
} as const;

export type { StorylineAngleType };
