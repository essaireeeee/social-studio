"use client";

import { useRouter } from "next/navigation";
import { useMode } from "@/hooks/useMode";
import { useRepository } from "@/hooks/useRepository";
import { relativeDay } from "@/lib/calendar/labels";
import { dayOf, todayKey } from "@/lib/calendar/time";
import { draftFromBriefDraft } from "@/lib/calendar/studio-link";
import {
  acceptSuggestion,
  dismissSuggestion,
  planSuggestion,
  restoreSuggestion,
  snoozeSuggestion,
  type SnoozeChoice,
} from "@/lib/suggestions/actions";
import { applyRefinements } from "@/lib/suggestions/ai";
import { requestRefinements } from "@/lib/suggestions/ai-client";
import type { DismissReason } from "@/lib/suggestions/engine";
import { useStudioStore } from "@/stores/studio.store";
import { toast } from "@/stores/toast.store";
import type { Settings } from "@/types/domain";
import type { Suggestion } from "@/types/v2";

/** Actions d'une carte (section 9.6). Refus et report s'annulent depuis la bannière. */
export function useSuggestionActions(settings: Settings | undefined) {
  const repository = useRepository();
  const router = useRouter();
  const { setMode } = useMode();
  const tz = settings?.calendar.timeZone ?? "Europe/Paris";

  const guard = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Action impossible.", "danger");
    }
  };

  /** Rédiger : Studio pré-rempli, la suggestion passe « acceptée ». */
  const write = (s: Suggestion) =>
    guard(async () => {
      if (!repository) return;
      await setMode(s.mode);
      useStudioStore
        .getState()
        .updateDraft(() =>
          draftFromBriefDraft(s.briefDraft, { platform: s.platforms[0], categoryId: s.categoryId }),
        );
      await acceptSuggestion(repository, s);
      router.push("/studio");
    });

  const plan = (s: Suggestion) =>
    guard(async () => {
      if (!repository || !settings) return;
      const now = new Date();
      const item = await planSuggestion(repository, s, { now, prefs: settings.calendar });
      const when = relativeDay(dayOf(item.scheduledAt!, tz), todayKey(now, tz));
      toast(`Idée ajoutée au calendrier : ${when.toLowerCase()}.`, "success", {
        label: "Voir le calendrier",
        onClick: () => router.push("/calendar"),
      });
    });

  const snooze = (s: Suggestion, choice: SnoozeChoice) =>
    guard(async () => {
      if (!repository) return;
      const day = await snoozeSuggestion(repository, s, choice, { now: new Date(), timeZone: tz });
      toast(`Reportée : ${relativeDay(day, todayKey(new Date(), tz)).toLowerCase()}.`, "neutral", {
        label: "Annuler",
        onClick: () => void restoreSuggestion(repository, s),
      });
    });

  const dismiss = (s: Suggestion, reason?: DismissReason) =>
    guard(async () => {
      if (!repository) return;
      await dismissSuggestion(repository, s, reason, new Date());
      toast("Idée ignorée. Elle ne sera plus proposée.", "neutral", {
        label: "Annuler",
        onClick: () => void restoreSuggestion(repository, s),
      });
    });

  /** « Affiner avec l'IA » : titres reformulés et angle, sans fait nouveau. */
  const refine = (list: readonly Suggestion[]) =>
    guard(async () => {
      const provider = settings?.aiProvider;
      if (!repository || !provider || provider === "native" || !list.length) return;
      const response = await requestRefinements(list, provider);
      if (response.status !== "ok" || !response.refinements) {
        toast(response.message ?? "IA indisponible : idées inchangées.", "danger");
        return;
      }
      const { updated, rejected } = applyRefinements(list, response.refinements);
      if (updated.length) await repository.suggestions.bulkPut(updated);
      toast(
        `${updated.length} idée${updated.length > 1 ? "s" : ""} affinée${updated.length > 1 ? "s" : ""}${rejected ? ` (${rejected} reformulation${rejected > 1 ? "s" : ""} écartée${rejected > 1 ? "s" : ""} : fait absent de l'idée)` : ""}.`,
        "success",
      );
    });

  return { write, plan, snooze, dismiss, refine, timeZone: tz };
}
