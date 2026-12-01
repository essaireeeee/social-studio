/**
 * Registre des générateurs (section 9.2). Pour en ajouter un : un fichier pur dans ce dossier,
 * un type dans `SuggestionKindSchema` (`types/v2.ts`), son libellé dans `KIND_LABELS`, puis
 * une entrée ici et ses tests dans `tests/unit/suggestions/`.
 */
import type { SuggestionKind } from "@/types/v2";
import type { Generator } from "../types";
import { anniversary } from "./anniversary";
import { calendarGap } from "./calendar-gap";
import { campaignNext } from "./campaign-next";
import { fighterSpotlight } from "./fighter-spotlight";
import { formatBalance } from "./format-balance";
import { mediaRelay } from "./media-relay";
import { newsMention } from "./news-mention";
import { resultFollowup } from "./result-followup";
import { ticketingPush } from "./ticketing-push";
import { topPerformer } from "./top-performer";
import { unpublishedReady } from "./unpublished-ready";
import { upcomingEvent } from "./upcoming-event";

export const GENERATORS: Record<SuggestionKind, Generator> = {
  upcoming_event: upcomingEvent,
  fighter_spotlight: fighterSpotlight,
  campaign_next: campaignNext,
  calendar_gap: calendarGap,
  ticketing_push: ticketingPush,
  media_relay: mediaRelay,
  anniversary,
  result_followup: resultFollowup,
  unpublished_ready: unpublishedReady,
  format_balance: formatBalance,
  top_performer: topPerformer,
  news_mention: newsMention,
};
