"use client";

import { Lightbulb, RefreshCw, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LargeTitle } from "@/components/layout/ScreenTitle";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { useNow } from "@/hooks/useNow";
import { useRepository } from "@/hooks/useRepository";
import { useSuggestions } from "@/hooks/useSuggestions";
import { daysBetween, dayOf, todayKey } from "@/lib/calendar/time";
import { refreshNews } from "@/lib/news/actions";
import { markSeen } from "@/lib/suggestions/actions";
import { daysAgo } from "@/lib/suggestions/context";
import { segmentLists, type Segment } from "@/lib/suggestions/engine";
import { SEGMENT_LABELS } from "@/lib/suggestions/labels";
import { toast } from "@/stores/toast.store";
import { SuggestionCard } from "./SuggestionCard";
import { useSuggestionActions } from "./useSuggestionActions";

const SEGMENTS = (Object.keys(SEGMENT_LABELS) as Segment[]).map((value) => ({
  value,
  label: SEGMENT_LABELS[value],
}));
const EMPTY: Record<Segment, string> = {
  today: "Rien à proposer aujourd'hui : le rythme est tenu et rien n'arrive à échéance.",
  week: "Rien de prévu à suggérer pour les 7 prochains jours.",
  later: "Aucune idée reportée ni à plus d'une semaine.",
};

/** Onglet Idées (section 9.6) : une liste courte et justifiée de publications à faire. */
export function IdeasPage() {
  const repository = useRepository();
  const view = useSuggestions();
  const now = useNow(60_000);
  const actions = useSuggestionActions(view?.settings);
  const [segment, setSegment] = useState<Segment>("today");
  const [refreshing, setRefreshing] = useState(false);
  const tz = actions.timeZone;
  const today = now ? todayKey(now, tz) : undefined;
  const lists = view && today ? segmentLists(view.suggestions, today) : undefined;
  const open = lists ? lists.today.length + lists.week.length : 0;

  // Flux d'actualité à l'ouverture, au plus une fois par heure et par source.
  useEffect(() => {
    if (repository) void refreshNews(repository, { now: new Date() }).catch(() => undefined);
  }, [repository]);
  // Idées vues pendant la visite : elles ne sont plus « nouvelles » à la suivante.
  const shown = useRef<string[]>([]);
  const newIds = lists?.[segment]
    .filter((s) => s.status === "new")
    .map((s) => s.id)
    .join(",");
  useEffect(() => {
    if (newIds) shown.current = [...new Set([...shown.current, ...newIds.split(",")])];
  }, [newIds]);
  useEffect(
    () => () => {
      if (repository && shown.current.length) void markSeen(repository, shown.current);
    },
    [repository],
  );

  const refresh = async () => {
    if (!repository || !view) return;
    setRefreshing(true);
    try {
      const report = await refreshNews(repository, { now: new Date(), force: true });
      await view.refresh();
      const failed = report.errors.map((e) => `${e.source} (${e.message})`).join(", ");
      toast(
        failed ? `Idées recalculées. Flux en échec : ${failed}` : "Idées recalculées.",
        failed ? "danger" : "success",
      );
    } catch (error) {
      toast(error instanceof Error ? error.message : "Actualisation impossible.", "danger");
    } finally {
      setRefreshing(false);
    }
  };

  const time = view?.updatedAt
    ? new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: tz }).format(
        view.updatedAt,
      )
    : undefined;
  const ai = view && view.settings.aiProvider !== "native";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pt-3 pb-24 sm:px-6 md:pb-10">
      <header className="flex flex-col gap-1">
        <LargeTitle>Idées</LargeTitle>
        <p className="text-subheadline text-muted-foreground" data-testid="ideas-status">
          {time && lists
            ? `Mis à jour à ${time} · ${open} suggestion${open > 1 ? "s" : ""}`
            : "Calcul des idées…"}
        </p>
        <p className="text-footnote text-muted-foreground">
          {view?.lastPublication && now
            ? `Dernière publication enregistrée : ${daysAgo(daysBetween(dayOf(view.lastPublication, tz), todayKey(now, tz)))}.`
            : "Aucune publication enregistrée."}{" "}
          <Link
            href="/library?import=instagram"
            className="text-label underline underline-offset-2 hover:opacity-70"
          >
            Importer mes derniers posts
          </Link>
        </p>
      </header>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented label="Période" value={segment} options={SEGMENTS} onChange={setSegment} />
        <Button variant="secondary" size="sm" loading={refreshing} onClick={() => void refresh()}>
          <RefreshCw aria-hidden="true" /> Actualiser
        </Button>
        {ai && lists?.[segment].length ? (
          <Button variant="secondary" size="sm" onClick={() => void actions.refine(lists[segment])}>
            <Sparkles aria-hidden="true" /> Affiner avec l&apos;IA
          </Button>
        ) : null}
      </div>
      {!view || !lists || !today ? (
        <Skeleton className="h-48 rounded-lg" />
      ) : !view.realData ? (
        <EmptyState
          icon={Lightbulb}
          title="Pas encore de données réelles"
          description="Les idées partent de vos publications enregistrées, du calendrier, des événements et des campagnes. Les exemples fictifs n'en produisent aucune."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link href="/library?import=instagram">Importer mes derniers posts</Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/events">Ajouter un événement</Link>
              </Button>
            </div>
          }
        />
      ) : lists[segment].length === 0 ? (
        <EmptyState icon={Lightbulb} title="Aucune idée" description={EMPTY[segment]} />
      ) : (
        <ul className="flex flex-col gap-3" aria-label={`Idées : ${SEGMENT_LABELS[segment]}`}>
          {lists[segment].map((s) => (
            <li key={s.id}>
              <SuggestionCard suggestion={s} today={today} actions={actions} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
