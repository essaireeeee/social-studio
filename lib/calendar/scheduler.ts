/**
 * Planificateur des rappels (section 7.5) : toutes les 30 secondes et à chaque retour au
 * premier plan, les rappels échus sont marqués affichés et remontés à l'interface. Au premier
 * passage, ceux échus pendant l'absence sont regroupés. Les posts passés sans publication
 * passent « Non publié ». Ne fonctionne que si l'application est ouverte : l'interface le dit.
 */
import type { DataRepository } from "@/lib/database/repository";
import type { CalendarItem, Reminder } from "@/types/v2";
import { detectMissed } from "./actions";
import { whenLabel } from "./labels";
import { isDue } from "./reminders";
import { zonedParts, type DayKey } from "./time";

export const SCHEDULER_INTERVAL_MS = 30_000;

export interface FiredReminder {
  reminder: Reminder;
  item: CalendarItem;
}

export interface TickResult {
  fired: FiredReminder[];
  missed: CalendarItem[];
  /** Premier passage depuis l'ouverture : les rappels échus l'ont été pendant l'absence. */
  first: boolean;
}

/** Un passage : rappels échus marqués affichés, posts manqués détectés. */
export async function runTick(
  repository: DataRepository,
  options: { now: Date; timeZone: string; first: boolean },
): Promise<TickResult> {
  const { now, timeZone, first } = options;
  const due = (await repository.reminders.list({ orderBy: "fireAt" })).filter((r) => isDue(r, now));
  const fired: FiredReminder[] = [];
  for (const reminder of due) {
    const item = await repository.calendarItems.get(reminder.calendarItemId);
    if (!item || item.status === "published" || item.status === "cancelled") {
      await repository.reminders.put({ ...reminder, dismissedAt: now.toISOString() });
      continue;
    }
    const marked = { ...reminder, firedAt: now.toISOString(), snoozedUntil: undefined };
    await repository.reminders.put(marked);
    fired.push({ reminder: marked, item });
  }
  const missed = first ? await detectMissed(repository, now, timeZone) : [];
  return { fired, missed, first };
}

/** Texte de la bannière d'un rappel : « Rappel : Présentation de X, aujourd'hui 18 h ». */
export function reminderText(fired: FiredReminder, today: DayKey, timeZone: string): string {
  const at = fired.item.scheduledAt;
  if (!at) return `Rappel : ${fired.item.title}`;
  // Pour une série, l'occurrence visée se déduit de l'heure du rappel.
  const occurrence = new Date(
    new Date(fired.reminder.fireAt).getTime() - fired.reminder.offsetMinutes * 60_000,
  );
  const { day, time } = zonedParts(fired.item.rrule ? occurrence.toISOString() : at, timeZone);
  const allDay = fired.item.allDay;
  return `Rappel : ${fired.item.title}, ${whenLabel(day, allDay ? undefined : time, today)}`;
}

/** Messages à afficher pour un passage (bannières). */
export function tickMessages(result: TickResult, today: DayKey, timeZone: string): string[] {
  const messages: string[] = [];
  if (result.first && result.fired.length > 1) {
    messages.push(`${result.fired.length} rappels pendant votre absence`);
  } else {
    for (const fired of result.fired) messages.push(reminderText(fired, today, timeZone));
  }
  const missed = result.missed.length;
  if (missed === 1) messages.push("1 post prévu n'a pas été marqué comme publié");
  else if (missed > 1) messages.push(`${missed} posts prévus n'ont pas été marqués comme publiés`);
  return messages;
}

/**
 * Démarre le planificateur dans le navigateur. `onTick` reçoit chaque passage non vide.
 * Renvoie la fonction d'arrêt.
 */
export function startScheduler(
  tick: (first: boolean) => Promise<void>,
  intervalMs = SCHEDULER_INTERVAL_MS,
): () => void {
  let first = true;
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await tick(first);
      first = false;
    } finally {
      running = false;
    }
  };
  const onVisible = () => {
    if (document.visibilityState === "visible") void run();
  };
  void run();
  const timer = window.setInterval(() => void run(), intervalMs);
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisible);
  };
}
