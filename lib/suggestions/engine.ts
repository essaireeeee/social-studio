/**
 * Score, fusion et sélection des suggestions (section 9.5). Logique pure.
 *
 * - score = urgence + manque + importance + équilibre + fraîcheur, moins une pénalité si une
 *   idée proche (même type, une source en commun) a été refusée dans les 14 derniers jours ;
 * - une idée refusée ne revient pas (même `dedupeKey`), sauf « Mauvais moment » après 7 jours ;
 * - liste du jour : 8 au plus, au moins 2 types différents quand c'est possible.
 */
import { addDays, type DayKey } from "@/lib/calendar/time";
import type { Suggestion, SuggestionPriority } from "@/types/v2";
import { buildContext } from "./context";
import { GENERATORS } from "./generators";
import {
  BAD_TIMING_RETRY_DAYS,
  DAILY_MAX,
  DAILY_MIN_KINDS,
  DISMISS_WINDOW_DAYS,
  FORGET_AFTER_DAYS,
} from "./rules";
import type { Candidate, ScoreSignals, SuggestionInput } from "./types";

export type DismissReason = "not_relevant" | "done" | "bad_timing";

export const DISMISS_PENALTY: Record<DismissReason | "none", number> = {
  not_relevant: 20,
  done: 10,
  bad_timing: 5,
  none: 10,
};

const DAY_MS = 86_400_000;
const sum = (s: ScoreSignals) => s.urgency + s.gap + s.importance + s.balance + s.freshness;

export function priorityOf(score: number): SuggestionPriority {
  if (score >= 60) return "high";
  if (score >= 35) return "medium";
  return "low";
}

/** Tous les candidats des générateurs, dédoublonnés par `dedupeKey` (meilleur gardé). */
export function generateCandidates(input: SuggestionInput): Candidate[] {
  const ctx = buildContext(input);
  const best = new Map<string, Candidate>();
  for (const generator of Object.values(GENERATORS)) {
    for (const c of generator(ctx)) {
      const current = best.get(c.dedupeKey);
      if (!current || sum(c.signals) > sum(current.signals)) best.set(c.dedupeKey, c);
    }
  }
  return [...best.values()];
}

const sourceKeys = (s: Pick<Suggestion, "sources">) =>
  new Set(s.sources.filter((x) => x.type !== "calendar").map((x) => `${x.type}:${x.id}`));

/** Pénalité : idée du même type, partageant une source, refusée il y a moins de 14 jours. */
export function dismissPenalty(c: Candidate, stored: readonly Suggestion[], now: Date): number {
  const keys = sourceKeys(c);
  let penalty = 0;
  for (const s of stored) {
    if (s.status !== "dismissed" || s.kind !== c.kind || !s.dismissedAt) continue;
    if (now.getTime() - Date.parse(s.dismissedAt) > DISMISS_WINDOW_DAYS * DAY_MS) continue;
    if (![...sourceKeys(s)].some((k) => keys.has(k))) continue;
    const reason = (s.dismissReason as DismissReason | undefined) ?? "none";
    penalty = Math.max(penalty, DISMISS_PENALTY[reason] ?? DISMISS_PENALTY.none);
  }
  return penalty;
}

export function scoreOf(c: Candidate, stored: readonly Suggestion[], now: Date): number {
  return Math.max(0, Math.min(100, Math.round(sum(c.signals) - dismissPenalty(c, stored, now))));
}

/** Vrai si l'idée enregistrée empêche de reproposer la même. */
function blocks(s: Suggestion, now: Date): boolean {
  if (s.status === "accepted") return true;
  if (s.status !== "dismissed") return false;
  if (s.dismissReason !== "bad_timing" || !s.dismissedAt) return true;
  return now.getTime() - Date.parse(s.dismissedAt) < BAD_TIMING_RETRY_DAYS * DAY_MS;
}

export interface MergeResult {
  put: Suggestion[];
  remove: string[];
}

/**
 * Fusionne les candidats du jour avec les suggestions enregistrées : mise à jour du texte des
 * idées encore valables (statut, date de création et reformulation IA gardés), ajout des
 * nouvelles, retrait de celles qui ne se justifient plus. Les idées refusées ou acceptées
 * sont gardées 90 jours pour ne pas revenir.
 */
export function mergeSuggestions(
  candidates: readonly Candidate[],
  stored: readonly Suggestion[],
  now: Date,
  newId: () => string,
): MergeResult {
  const byKey = new Map(stored.map((s) => [s.dedupeKey, s]));
  const live = new Set<string>();
  const put: Suggestion[] = [];
  const remove: string[] = [];
  for (const c of candidates) {
    const prev = byKey.get(c.dedupeKey);
    if (prev && blocks(prev, now)) continue;
    live.add(c.dedupeKey);
    const score = scoreOf(c, stored, now);
    const snoozed =
      prev?.status === "snoozed" &&
      prev.snoozedUntil &&
      Date.parse(prev.snoozedUntil) > now.getTime();
    put.push({
      id: prev?.id ?? newId(),
      kind: c.kind,
      status: snoozed ? "snoozed" : prev?.status === "seen" ? "seen" : "new",
      title: c.title,
      why: c.why,
      sources: c.sources,
      mode: c.mode,
      categoryId: c.categoryId,
      platforms: c.platforms,
      ...(c.suggestedDate ? { suggestedDate: c.suggestedDate } : {}),
      score,
      priority: priorityOf(score),
      briefDraft: c.briefDraft,
      dedupeKey: c.dedupeKey,
      ...(snoozed ? { snoozedUntil: prev!.snoozedUntil } : {}),
      ...(prev?.refined ? { refined: prev.refined } : {}),
      createdAt: prev?.createdAt ?? now.toISOString(),
    });
  }
  for (const s of stored) {
    if (live.has(s.dedupeKey)) continue;
    const kept = s.status === "dismissed" || s.status === "accepted";
    const at = Date.parse(s.dismissedAt ?? s.createdAt);
    if (!kept || now.getTime() - at > FORGET_AFTER_DAYS * DAY_MS) remove.push(s.id);
  }
  return { put, remove };
}

const byScore = (a: Suggestion, b: Suggestion) => b.score - a.score;

/** Liste du jour : 8 au plus, au moins 2 types différents si possible. */
export function pickDaily(suggestions: readonly Suggestion[], max = DAILY_MAX): Suggestion[] {
  const sorted = [...suggestions].sort(byScore);
  const picked = sorted.slice(0, max);
  const kinds = new Set(picked.map((s) => s.kind));
  if (kinds.size < DAILY_MIN_KINDS && picked.length === max) {
    const other = sorted.slice(max).find((s) => !kinds.has(s.kind));
    if (other) picked[picked.length - 1] = other;
  }
  return picked.sort(byScore);
}

export type Segment = "today" | "week" | "later";

/** Répartition de l'écran Idées : Aujourd'hui · Cette semaine · Plus tard. */
export function segmentLists(
  suggestions: readonly Suggestion[],
  today: DayKey,
): Record<Segment, Suggestion[]> {
  const weekEnd = addDays(today, 7);
  const open = suggestions.filter((s) => s.status === "new" || s.status === "seen");
  const day = (s: Suggestion) => s.suggestedDate?.slice(0, 10) ?? today;
  const byDate = (a: Suggestion, b: Suggestion) =>
    day(a) === day(b) ? b.score - a.score : day(a) < day(b) ? -1 : 1;
  return {
    today: pickDaily(open.filter((s) => day(s) <= today)),
    week: open.filter((s) => day(s) > today && day(s) <= weekEnd).sort(byDate),
    later: [
      ...open.filter((s) => day(s) > weekEnd),
      ...suggestions.filter((s) => s.status === "snoozed"),
    ].sort(byDate),
  };
}
