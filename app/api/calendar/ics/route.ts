import { readJsonBody, reply } from "@/lib/ai/http";
import { IcsRequestSchema } from "@/lib/calendar/export";
import { buildIcs, icsFileName } from "@/lib/calendar/ics";

/**
 * Export `.ics` d'une sélection d'éléments du calendrier (section 7.5) : un `VALARM` par
 * rappel, `UID` stable. Rien n'est stocké côté serveur.
 */
export async function POST(request: Request): Promise<Response> {
  const parsed = IcsRequestSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    return reply(
      { error: "invalid_request", message: "Sélection invalide : export impossible." },
      400,
    );
  }
  const { items, reminders, timeZone, label } = parsed.data;
  const result = buildIcs(items, reminders, timeZone);
  if (!result.ok) return reply({ error: "empty", message: result.error }, 422);
  return new Response(result.ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${icsFileName(label ?? "calendrier-hexagone")}"`,
      "Cache-Control": "no-store",
    },
  });
}
