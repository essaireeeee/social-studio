/** Contrat de la route `/api/calendar/ics` et appel depuis le navigateur. */
import { z } from "zod";
import { CalendarItemSchema, ReminderSchema, type CalendarItem, type Reminder } from "@/types/v2";

export const IcsRequestSchema = z.object({
  items: z.array(CalendarItemSchema).min(1).max(2000),
  reminders: z
    .array(ReminderSchema)
    .max(10_000)
    .default(() => []),
  timeZone: z
    .string()
    .min(1)
    .max(64)
    .refine((tz) => {
      try {
        new Intl.DateTimeFormat("fr-FR", { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    }, "Fuseau inconnu."),
  /** Libellé de la sélection, pour le nom du fichier. */
  label: z.string().max(80).optional(),
});
export type IcsRequest = z.infer<typeof IcsRequestSchema>;

/**
 * Télécharge un `.ics` pour une sélection (« Ajouter à mon calendrier », « Exporter la
 * période »). Renvoie un message d'erreur lisible, ou `null` si le fichier est parti.
 */
export async function downloadIcs(
  items: readonly CalendarItem[],
  reminders: readonly Reminder[],
  timeZone: string,
  label: string,
): Promise<string | null> {
  try {
    const response = await fetch("/api/calendar/ics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, reminders, timeZone, label }),
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { message?: string };
      return body.message ?? "Export impossible.";
    }
    const blob = await response.blob();
    const name =
      /filename="([^"]+)"/.exec(response.headers.get("Content-Disposition") ?? "")?.[1] ??
      "calendrier.ics";
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return null;
  } catch {
    return "Serveur local injoignable : export impossible.";
  }
}
