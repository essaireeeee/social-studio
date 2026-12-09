"use client";

import { useMemo } from "react";
import { TodayBlocks } from "@/components/calendar/TodayBlocks";
import { RuleOfTheDayCard } from "@/components/french/RuleOfTheDayCard";
import { TodayIdeas } from "@/components/ideas/TodayIdeas";
import { useCalendarData } from "@/hooks/useCalendarData";
import { useDashboardData } from "@/hooks/useDashboardData";
import { useNow } from "@/hooks/useNow";
import { useSuggestions } from "@/hooks/useSuggestions";
import { todayKey } from "@/lib/calendar/time";
import { agendaOf, campaignCounts, pendingValidation } from "@/lib/dashboard/overview";
import { dashboardStats } from "@/lib/dashboard/stats";
import { segmentLists } from "@/lib/suggestions/engine";
import { DashboardFigures } from "./DashboardFigures";
import { DashboardHeader } from "./DashboardHeader";
import { EngagementBlock } from "./EngagementBlock";
import { RecentBlocks } from "./RecentBlocks";
import { ReferencesBlock } from "./ReferencesBlock";
import { StatusBlock } from "./StatusBlock";

const placeholder = <div className="h-32 animate-skeleton rounded-xl bg-fill" />;

/**
 * Accueil (section 16.2, refonte R3, modèle `dashboard-01`) : chiffres du jour, agenda et
 * idées, engagement (seulement avec des relevés du CM), puis l'activité récente et l'état de
 * l'outil. Chaque chiffre est un compte de la base : aucune tendance ni statistique inventée.
 */
export function DashboardPage() {
  const data = useDashboardData();
  const calendar = useCalendarData();
  const suggestions = useSuggestions();
  const now = useNow(60_000);

  const stats = useMemo(
    () => (data ? dashboardStats(data.generations, data.wordings) : null),
    [data],
  );
  const agenda = calendar && now ? agendaOf(calendar, now) : undefined;
  const ideas =
    suggestions && now
      ? segmentLists(suggestions.suggestions, todayKey(now, suggestions.settings.calendar.timeZone))
      : undefined;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 pt-3 pb-10 sm:px-6 lg:gap-5">
      <DashboardHeader />

      <DashboardFigures
        pending={data ? pendingValidation(data.generations) : undefined}
        agenda={agenda}
        ideas={
          ideas && suggestions
            ? {
                today: ideas.today.slice(0, 3).length,
                week: ideas.week.length,
                realData: suggestions.realData,
              }
            : undefined
        }
        campaigns={calendar ? campaignCounts(calendar.campaigns) : undefined}
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(18rem,1fr))]">
        {agenda ? (
          <TodayBlocks agenda={agenda} />
        ) : (
          <>
            {placeholder}
            {placeholder}
          </>
        )}
        {ideas && suggestions?.realData ? (
          <div className="flex md:col-span-2 lg:col-span-1 [&>section]:flex-1">
            <TodayIdeas ideas={ideas.today.slice(0, 3)} />
          </div>
        ) : null}
      </div>

      {data ? <EngagementBlock wordings={data.wordings} engagement={data.engagement} /> : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <RecentBlocks stats={stats} />
        <div className="flex min-w-0 flex-col gap-4">
          <ReferencesBlock stats={stats} />
          <StatusBlock />
        </div>
      </div>

      <RuleOfTheDayCard />
    </div>
  );
}
