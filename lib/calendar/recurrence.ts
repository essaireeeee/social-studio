/**
 * Récurrence (section 7.3) : règle RFC 5545 développée en heure murale du fuseau d'affichage.
 * La règle part d'une date « flottante » (heure murale codée comme UTC), puis chaque occurrence
 * est convertie dans le fuseau : un post hebdomadaire à 18 h reste à 18 h après le changement
 * d'heure. Format stocké dans `CalendarItem.rrule` : la règle (« FREQ=WEEKLY;BYDAY=MO »),
 * éventuellement suivie d'une ligne `EXDATE;VALUE=DATE:…` (occurrences retirées).
 */
import { RRule } from "rrule";
import { WEEKDAYS } from "./labels";
import { addDays, toUtcIso, zonedParts, type DayKey } from "./time";

export type RecurrencePreset =
  | { kind: "none" }
  | { kind: "daily" }
  | { kind: "weekly"; days: number[] }
  | { kind: "monthly" }
  | { kind: "custom"; rule: string };

export interface Recurrence {
  rule: string;
  exdates: DayKey[];
}

const EXDATE_PREFIX = "EXDATE;VALUE=DATE:";
const compact = (day: DayKey) => day.replaceAll("-", "");
const expand = (value: string): DayKey =>
  `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;

export function parseRecurrence(value: string): Recurrence {
  const lines = value
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const rule = (lines.find((l) => !l.startsWith("EXDATE")) ?? "").replace(/^RRULE:/, "");
  const exdates = lines
    .filter((l) => l.startsWith(EXDATE_PREFIX))
    .flatMap((l) => l.slice(EXDATE_PREFIX.length).split(","))
    .filter((v) => /^\d{8}$/.test(v))
    .map(expand);
  return { rule, exdates };
}

export function formatRecurrence({ rule, exdates }: Recurrence): string {
  const unique = [...new Set(exdates)].sort();
  return unique.length ? `${rule}\n${EXDATE_PREFIX}${unique.map(compact).join(",")}` : rule;
}

/** Message d'erreur, ou `null` si la règle est utilisable. */
export function ruleError(rule: string): string | null {
  try {
    const options = RRule.parseString(rule.replace(/^RRULE:/, ""));
    if (options.freq === undefined) return "Fréquence absente (FREQ=DAILY, WEEKLY, MONTHLY…).";
    // YEARLY = 0 … DAILY = 3, HOURLY = 4 : rien de plus fréquent que le quotidien.
    if (options.freq > RRule.DAILY) return "Fréquence trop rapprochée : au plus une fois par jour.";
    return null;
  } catch {
    return "Règle illisible (format RFC 5545 attendu, ex. FREQ=WEEKLY;BYDAY=MO).";
  }
}

const RRULE_DAYS = [RRule.MO, RRule.TU, RRule.WE, RRule.TH, RRule.FR, RRule.SA, RRule.SU];

export function presetToRule(preset: RecurrencePreset): string | undefined {
  switch (preset.kind) {
    case "none":
      return undefined;
    case "daily":
      return "FREQ=DAILY";
    case "weekly": {
      const days = [...new Set(preset.days)].sort().map((d) => RRULE_DAYS[d]!.toString());
      return days.length ? `FREQ=WEEKLY;BYDAY=${days.join(",")}` : "FREQ=WEEKLY";
    }
    case "monthly":
      return "FREQ=MONTHLY";
    case "custom":
      return preset.rule.replace(/^RRULE:/, "").trim() || undefined;
  }
}

export function ruleToPreset(rule: string | undefined): RecurrencePreset {
  if (!rule) return { kind: "none" };
  const { rule: bare } = parseRecurrence(rule);
  if (bare === "FREQ=DAILY") return { kind: "daily" };
  if (bare === "FREQ=MONTHLY") return { kind: "monthly" };
  const weekly =
    /^FREQ=WEEKLY(?:;BYDAY=((?:MO|TU|WE|TH|FR|SA|SU)(?:,(?:MO|TU|WE|TH|FR|SA|SU))*))?$/.exec(bare);
  if (weekly) {
    const codes = weekly[1]?.split(",") ?? [];
    return {
      kind: "weekly",
      days: codes.map((c) => RRULE_DAYS.findIndex((d) => d.toString() === c)),
    };
  }
  return { kind: "custom", rule: bare };
}

/** « Tous les jours », « Chaque semaine : lundi, mercredi », « Tous les mois ». */
export function describeRecurrence(value: string | undefined): string {
  if (!value) return "Jamais";
  const preset = ruleToPreset(value);
  switch (preset.kind) {
    case "daily":
      return "Tous les jours";
    case "monthly":
      return "Tous les mois";
    case "weekly":
      return preset.days.length
        ? `Chaque semaine : ${preset.days.map((d) => WEEKDAYS[d]).join(", ")}`
        : "Chaque semaine";
    default:
      return "Personnalisée";
  }
}

function buildRule(value: string, scheduledAt: string, timeZone: string) {
  const { rule, exdates } = parseRecurrence(value);
  const { day, time } = zonedParts(scheduledAt, timeZone);
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  const [h, min] = time.split(":").map(Number) as [number, number];
  const options = RRule.parseString(rule);
  const rrule = new RRule({ ...options, dtstart: new Date(Date.UTC(y, m - 1, d, h, min)) });
  return { rrule, exdates: new Set(exdates), time };
}

const floating = (day: DayKey, end = false) => {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d, end ? 23 : 0, end ? 59 : 0, end ? 59 : 0));
};

/** Occurrences comprises entre deux jours inclus, en instants UTC. */
export function occurrences(
  value: string,
  scheduledAt: string,
  from: DayKey,
  to: DayKey,
  timeZone: string,
): { day: DayKey; iso: string }[] {
  const { rrule, exdates } = buildRule(value, scheduledAt, timeZone);
  return rrule
    .between(floating(from), floating(to, true), true)
    .map((date) => {
      const day = date.toISOString().slice(0, 10);
      return { day, iso: toUtcIso(day, date.toISOString().slice(11, 16), timeZone) };
    })
    .filter((o) => !exdates.has(o.day));
}

/** Prochaine occurrence strictement après un instant, ou `undefined`. */
export function nextOccurrence(
  value: string,
  scheduledAt: string,
  after: string,
  timeZone: string,
): string | undefined {
  const start = zonedParts(after, timeZone).day;
  for (let window = 0; window < 6; window += 1) {
    const from = addDays(start, window * 400);
    const found = occurrences(value, scheduledAt, from, addDays(from, 399), timeZone).find(
      (o) => o.iso > after,
    );
    if (found) return found.iso;
  }
  return undefined;
}

/** Retire une occurrence (« Cette occurrence » modifiée ou supprimée). */
export function excludeDay(value: string, day: DayKey): string {
  const parsed = parseRecurrence(value);
  return formatRecurrence({ ...parsed, exdates: [...parsed.exdates, day] });
}

/** Arrête la série la veille d'un jour (« Toutes les suivantes » : une nouvelle série prend le relais). */
export function endBefore(value: string, day: DayKey): string {
  const parsed = parseRecurrence(value);
  const until = `${compact(addDays(day, -1))}T235959Z`;
  const rule = parsed.rule
    .split(";")
    .filter((p) => !/^(UNTIL|COUNT)=/.test(p))
    .concat(`UNTIL=${until}`)
    .join(";");
  return formatRecurrence({ rule, exdates: parsed.exdates.filter((d) => d < day) });
}
