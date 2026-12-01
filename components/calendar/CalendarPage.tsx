"use client";

import { Plus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { LargeTitle } from "@/components/layout/ScreenTitle";
import { Button } from "@/components/ui/button";
import { Fab } from "@/components/ui/fab";
import { Skeleton } from "@/components/ui/skeleton";
import { useCalendarData } from "@/hooks/useCalendarData";
import { useCalendarView } from "@/hooks/useCalendarView";
import { useMode } from "@/hooks/useMode";
import { useNow } from "@/hooks/useNow";
import { useRepository } from "@/hooks/useRepository";
import { markItemPublished } from "@/lib/calendar/actions";
import { downloadIcs } from "@/lib/calendar/export";
import { isReadOnly } from "@/lib/calendar/items";
import { periodLabel, periodRange, stepPeriod } from "@/lib/calendar/period";
import { dayOf, isDayKey, todayKey, type DayKey } from "@/lib/calendar/time";
import {
  activeFilterCount,
  EMPTY_FILTERS,
  entriesBetween,
  entryForItem,
  matchesFilters,
  type CalendarEntry,
  type CalendarFilters,
} from "@/lib/calendar/views";
import { toast } from "@/stores/toast.store";
import type { CalendarItem } from "@/types/v2";
import { CalendarToolbar } from "./CalendarToolbar";
import { CalendarViews } from "./CalendarViews";
import { FiltersSheet } from "./FiltersSheet";
import { ItemFormSheet, type FormRequest } from "./ItemFormSheet";
import { ItemSheet } from "./ItemSheet";
import { PublishItemDialog } from "./PublishItemDialog";
import { RemindersInbox } from "./RemindersInbox";
import { useOpenInStudio } from "./useOpenInStudio";

/** Calendrier éditorial (section 7). L'application planifie et rappelle ; elle ne publie rien. */
export function CalendarPage() {
  const data = useCalendarData();
  const repository = useRepository();
  const { mode } = useMode();
  const now = useNow(30_000);
  const [view, setView] = useCalendarView();
  // « ?day= » (sources des idées) : la vue s'ouvre sur ce jour.
  const requested = useSearchParams().get("day");
  const [anchorState, setAnchor] = useState<DayKey | null>(() =>
    requested && isDayKey(requested) ? requested : null,
  );
  const [selectedState, setSelected] = useState<DayKey | null>(null);
  const [filters, setFilters] = useState<CalendarFilters>(EMPTY_FILTERS);
  const [opened, setOpened] = useState<CalendarEntry | null>(null);
  const [form, setForm] = useState<FormRequest | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [quickPublish, setQuickPublish] = useState<CalendarItem | null>(null);
  const openInStudio = useOpenInStudio();

  if (!data || !now) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 pt-3 sm:px-6">
        <LargeTitle>Calendrier</LargeTitle>
        <Skeleton className="mt-6 h-96 rounded-xl" />
      </div>
    );
  }
  const { timeZone, prefs } = data;
  const today = todayKey(now, timeZone);
  const anchor = anchorState ?? today;
  const selected = selectedState ?? anchor;
  // Un élément ouvert reste à jour quand la base change (statut, date).
  const live = opened ? data.items.find((i) => i.id === opened.item.id) : undefined;
  const openedEntry = opened && live ? { ...opened, item: live } : null;

  const go = (next: DayKey) => {
    setAnchor(next);
    setSelected(next);
  };
  const create = (day?: DayKey, time?: string) => setForm({ day: day ?? selected, time });
  const openItem = (item: CalendarItem) => setOpened(entryForItem(item, timeZone, today));

  const exportPeriod = async () => {
    const { from, to } = periodRange(view, anchor);
    const keys = new Set(
      entriesBetween(
        data.items.filter((i) => matchesFilters(i, filters)),
        from,
        to,
        timeZone,
      )
        .filter((e) => !isReadOnly(e.item))
        .map((e) => e.item.id),
    );
    const items = data.stored.filter((i) => keys.has(i.id));
    const error = await downloadIcs(
      items,
      data.reminders,
      timeZone,
      `calendrier ${periodLabel(view, anchor, today)}`,
    );
    toast(
      error ??
        `${items.length} élément${items.length > 1 ? "s" : ""} exporté${items.length > 1 ? "s" : ""} (.ics).`,
      error ? "danger" : "success",
    );
  };

  const onSaved = (item: CalendarItem, created: boolean) => {
    if (created && item.type === "post" && !item.finalText) {
      toast("Idée enregistrée, sans texte pour l'instant.", "neutral", {
        label: "Rédiger dans le Studio",
        onClick: () => openInStudio(item),
      });
    }
    if (item.scheduledAt) setSelected(dayOf(item.scheduledAt, timeZone));
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 pt-3 pb-24 sm:px-6 md:pb-10">
      <header className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <LargeTitle>Calendrier</LargeTitle>
          <p className="text-subheadline text-muted-foreground">
            L&apos;application planifie et rappelle. Elle ne publie rien : vous publiez, puis vous
            marquez le post comme publié.
          </p>
        </div>
        <Button className="hidden md:inline-flex" onClick={() => create()}>
          <Plus aria-hidden="true" /> Nouvel élément
        </Button>
      </header>

      <RemindersInbox
        items={data.stored}
        reminders={data.reminders}
        timeZone={timeZone}
        now={now}
        onPublish={setQuickPublish}
        onReschedule={(item) => setForm({ item, day: today })}
      />

      <CalendarToolbar
        view={view}
        label={periodLabel(view, anchor, today)}
        filterCount={activeFilterCount(filters)}
        onView={setView}
        onPrev={() => go(stepPeriod(view, anchor, -1))}
        onNext={() => go(stepPeriod(view, anchor, 1))}
        onToday={() => go(today)}
        onFilters={() => setFiltersOpen(true)}
        onExport={() => void exportPeriod()}
      />

      <CalendarViews
        view={view}
        anchor={anchor}
        today={today}
        now={now}
        items={data.items}
        filters={filters}
        prefs={prefs}
        timeZone={timeZone}
        selectedDay={selected}
        onSelectDay={setSelected}
        onSwipe={(direction) => go(stepPeriod(view, anchor, direction))}
        onOpen={setOpened}
        onOpenItem={openItem}
        onCreate={create}
      />
      <Fab onClick={() => create()} label="Nouvel élément" />

      {openedEntry ? (
        <ItemSheet
          entry={openedEntry}
          reminders={data.reminders}
          settings={data.settings}
          timeZone={timeZone}
          now={now}
          onEdit={(entry) => {
            setOpened(null);
            setForm({
              item: entry.item,
              occurrence: entry.occurrence
                ? { day: entry.occurrence, iso: entry.iso ?? entry.occurrence }
                : undefined,
              day: entry.day,
            });
          }}
          onClose={() => setOpened(null)}
        />
      ) : null}
      {form ? (
        <ItemFormSheet
          request={form}
          reminders={data.reminders}
          timeZone={timeZone}
          mode={mode}
          onClose={() => setForm(null)}
          onSaved={onSaved}
        />
      ) : null}
      {filtersOpen ? (
        <FiltersSheet
          filters={filters}
          events={data.events}
          campaigns={data.campaigns}
          onChange={setFilters}
          onClose={() => setFiltersOpen(false)}
        />
      ) : null}
      {quickPublish && repository ? (
        <PublishItemDialog
          timeZone={timeZone}
          onClose={() => setQuickPublish(null)}
          onConfirm={async (input) => {
            const outcome = await markItemPublished(repository, quickPublish, input, new Date());
            toast(
              outcome.note
                ? `Marqué publié. ${outcome.note}`
                : "Marqué publié et ajouté à la bibliothèque.",
              "success",
            );
          }}
        />
      ) : null}
    </div>
  );
}
