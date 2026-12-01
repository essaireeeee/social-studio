/**
 * Correspondance d'un article avec la base (section 9.4) : nom complet ou surnom d'un
 * combattant, nom d'un événement (avec son numéro s'il en a un). Sans accents, insensible à
 * la casse, sur des mots entiers. Jamais sur le prénom seul. Logique pure.
 */
import { stripAccents } from "@/lib/editorial/text-utils";
import type { Fighter, HexEvent } from "@/types/domain";

/** Minuscules, sans accents, mots séparés par une espace, encadrés d'espaces. */
const words = (text: string) =>
  ` ${stripAccents(text.toLowerCase())
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()} `;

const contains = (haystack: string, name: string) => {
  const needle = words(name);
  return needle.trim().length >= 3 && haystack.includes(needle);
};

export interface NewsMatch {
  fighterIds: string[];
  eventIds: string[];
}

export function matchNews(
  text: string,
  fighters: readonly Fighter[],
  events: readonly HexEvent[],
): NewsMatch {
  const haystack = words(text);
  const fighterIds = fighters
    .filter((f) => {
      const full = `${f.firstName} ${f.lastName}`.trim();
      // Le nom complet exige prénom et nom ; un surnom d'au moins 4 lettres suffit.
      const byName = Boolean(f.firstName.trim()) && contains(haystack, full);
      const nickname = f.nickname?.trim() ?? "";
      const byNickname = nickname.replace(/\s/g, "").length >= 4 && contains(haystack, nickname);
      return byName || byNickname;
    })
    .map((f) => f.id);
  const eventIds = events
    .filter((e) => contains(haystack, e.number ? `${e.name} ${e.number}` : e.name))
    .map((e) => e.id);
  return { fighterIds, eventIds };
}
