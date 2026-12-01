"use client";

import { useSyncExternalStore } from "react";
import { CALENDAR_VIEWS, type CalendarView } from "@/lib/calendar/views";
import { readStored, writeStored } from "@/lib/shell/shortcuts";

const KEY = "hex-calendar-view";
const EVENT = "hex-calendar-view";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

const read = (): CalendarView => {
  const value = readStored(KEY);
  return CALENDAR_VIEWS.some((v) => v.value === value) ? (value as CalendarView) : "agenda";
};

/** Vue du calendrier, mémorisée sur l'appareil (Agenda par défaut, la plus lisible sur iPhone). */
export function useCalendarView(): [CalendarView, (view: CalendarView) => void] {
  const view = useSyncExternalStore(subscribe, read, () => "agenda" as const);
  const update = (next: CalendarView) => {
    writeStored(KEY, next);
    window.dispatchEvent(new Event(EVENT));
  };
  return [view, update];
}
