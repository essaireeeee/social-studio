"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useRepository } from "@/hooks/useRepository";
import { runTick, startScheduler, tickMessages } from "@/lib/calendar/scheduler";
import { todayKey } from "@/lib/calendar/time";
import { toast } from "@/stores/toast.store";

/** Notification du système (si autorisée), via le service worker quand il est actif. */
async function notifySystem(body: string) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    const options = { body, tag: body, data: { url: "/calendar" }, icon: "/icons/icon-192.png" };
    if (registration) await registration.showNotification("HEXAGONE MMA · Calendrier", options);
    else new Notification("HEXAGONE MMA · Calendrier", options);
  } catch {
    // La bannière suffit : la notification système est un complément.
  }
}

/**
 * Planificateur des rappels (section 7.5), actif sur tous les écrans tant que l'application
 * est ouverte : bannières, pastille de l'onglet Calendrier, notification du système.
 */
export function CalendarRuntime() {
  const repository = useRepository();
  const router = useRouter();
  useEffect(() => {
    if (!repository) return;
    return startScheduler(async (first) => {
      const { calendar } = await repository.getSettings();
      const now = new Date();
      const result = await runTick(repository, { now, timeZone: calendar.timeZone, first });
      const messages = tickMessages(result, todayKey(now, calendar.timeZone), calendar.timeZone);
      for (const message of messages.slice(0, 3)) {
        toast(message, "neutral", { label: "Voir", onClick: () => router.push("/calendar") });
      }
      if (calendar.systemNotifications && result.fired.length) {
        for (const message of messages.slice(0, 3)) void notifySystem(message);
      }
    });
  }, [repository, router]);
  return null;
}
