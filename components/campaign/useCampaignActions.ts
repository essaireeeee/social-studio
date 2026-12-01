"use client";

import { useRouter } from "next/navigation";
import { useRepository } from "@/hooks/useRepository";
import { useMode } from "@/hooks/useMode";
import { addAcceptedToCalendar, busySlots, planCsv, updateStep } from "@/lib/campaign/actions";
import { applyAiPlan } from "@/lib/campaign/ai";
import { requestAiPlan } from "@/lib/campaign/ai-client";
import { replan } from "@/lib/campaign/campaign";
import type { CampaignFact } from "@/lib/campaign/facts";
import { downloadIcs } from "@/lib/calendar/export";
import { draftFromBriefDraft } from "@/lib/calendar/studio-link";
import { todayKey } from "@/lib/calendar/time";
import type { CampaignData } from "@/hooks/useCampaignData";
import { useStudioStore } from "@/stores/studio.store";
import { toast } from "@/stores/toast.store";
import type { Fighter } from "@/types/domain";
import type { Campaign, CampaignIntensity, CampaignStep } from "@/types/v2";

function download(text: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Actions de l'écran campagne (section 8.6). */
export function useCampaignActions(
  campaign: Campaign | undefined,
  data: CampaignData | undefined,
  facts: readonly CampaignFact[],
) {
  const repository = useRepository();
  const router = useRouter();
  const { setMode } = useMode();
  const tz = data?.settings.calendar.timeZone ?? "Europe/Paris";
  const event = data?.events.find((e) => e.id === campaign?.eventId);

  const save = async (next: Campaign) => {
    await repository?.campaigns.put({ ...next, updatedAt: new Date().toISOString() });
  };

  const setStep = (step: CampaignStep, patch: Partial<CampaignStep>) =>
    campaign && save(updateStep(campaign, step.id, patch, new Date()));

  const changeIntensity = async (intensity: CampaignIntensity) => {
    if (!campaign || !data) return;
    const fighters = campaign.fighterIds.map((id) =>
      data.fighters.find((f) => f.id === id),
    ) as Fighter[];
    if (fighters.length < 2 || fighters.some((f) => !f))
      return toast("Fiches combattants introuvables : plan inchangé.", "danger");
    const now = new Date();
    const next = { ...campaign, intensity };
    const steps = replan(
      next,
      {
        fighters: [fighters[0]!, fighters[1]!],
        event,
        announceDay: campaign.createdAt.slice(0, 10),
      },
      {
        today: todayKey(now, tz),
        timeZone: tz,
        prefs: data.settings.calendar,
        busy: busySlots(data.calendarItems, data.campaigns, data.events, {
          timeZone: tz,
          eventId: campaign.eventId,
          excludeCampaignId: campaign.id,
        }),
        makeId: () => crypto.randomUUID(),
      },
    );
    await save({ ...next, steps });
    toast("Plan recalculé.", "success");
  };

  const addAll = async (only?: string) => {
    if (!campaign || !repository || !data) return;
    const result = await addAcceptedToCalendar(repository, campaign, event, {
      timeZone: tz,
      now: new Date(),
      reminders: data.settings.calendar.campaignReminders,
      only,
      includeProposed: !only,
    });
    if (result.created === 0) return toast("Aucune étape à ajouter.", "neutral");
    toast(
      `${result.created} étape${result.created > 1 ? "s" : ""} ajoutée${result.created > 1 ? "s" : ""} au calendrier${result.undated ? `, dont ${result.undated} « À confirmer »` : ""}.`,
      "success",
      { label: "Voir le calendrier", onClick: () => router.push("/calendar") },
    );
  };

  const exportIcs = async () => {
    if (!campaign || !data) return;
    const items = data.calendarItems.filter((i) => i.campaignId === campaign.id);
    if (!items.length) return toast("Ajoutez d'abord des étapes au calendrier.", "neutral");
    const reminders = (await repository?.reminders.list()) ?? [];
    const error = await downloadIcs(items, reminders, tz, `campagne ${campaign.name}`);
    toast(error ?? "Campagne exportée (.ics).", error ? "danger" : "success");
  };

  const exportCsv = () => {
    if (!campaign) return;
    download(
      planCsv(campaign, event, tz),
      `plan-${campaign.id.slice(0, 8)}.csv`,
      "text/csv;charset=utf-8",
    );
  };

  const enrich = async () => {
    const engine = data?.settings.aiProvider;
    if (!campaign || !engine || engine === "native") return;
    const values = facts.map((f) => `${f.label} : ${f.value}`);
    const response = await requestAiPlan(campaign, values, engine);
    if (response.status !== "ok" || !response.plan)
      return toast(response.message ?? "Enrichissement IA indisponible.", "neutral");
    const { steps, rejected } = applyAiPlan(campaign, response.plan, values, () =>
      crypto.randomUUID(),
    );
    await save({ ...campaign, steps });
    toast(
      `Plan enrichi par l'IA${rejected ? ` (${rejected} proposition${rejected > 1 ? "s" : ""} écartée${rejected > 1 ? "s" : ""} : date, horaire ou fait absent des fiches)` : ""}.`,
      "success",
    );
  };

  /** « Rédiger » : le Studio s'ouvre avec le brief de l'étape et le contexte de campagne. */
  const write = (step: CampaignStep) => {
    void setMode(step.mode);
    const studio = useStudioStore.getState();
    studio.updateDraft(() =>
      draftFromBriefDraft(step.briefDraft, {
        platform: step.platforms[0],
        categoryId: step.categoryId,
      }),
    );
    studio.setGeneration(undefined);
    studio.setCalendarItem(step.calendarItemId);
    router.push("/studio");
  };

  return {
    save,
    setStep,
    changeIntensity,
    addAll,
    exportIcs,
    exportCsv,
    enrich,
    write,
    event,
    timeZone: tz,
  };
}
