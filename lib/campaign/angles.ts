/**
 * Angles de campagne (section 8.3) : chaque angle naît d'un signal présent dans les faits et
 * affiche les faits sur lesquels il repose. Aucune phrase n'ajoute d'information absente des
 * fiches. Règle Samba Sima (V1) : présenté comme un crack, jamais en contexte de défaite.
 */
import { normalizeText } from "@/lib/editorial/text-utils";
import { fighterName } from "@/lib/studio/fighter-search";
import type { Fighter } from "@/types/domain";
import type { StorylineAngleType } from "@/types/v2";
import type { CampaignFact } from "./facts";

export interface AngleProposal {
  type: StorylineAngleType;
  /** Titre court de l'angle. */
  label: string;
  /** Phrase d'angle proposée, modifiable par le CM. */
  angle: string;
  facts: CampaignFact[];
}

export const ANGLE_LABELS: Record<StorylineAngleType, string> = {
  title_quest: "Une ceinture, deux trajectoires",
  defense: "Défense du titre",
  veteran_vs_prospect: "L'expérience face à la relève",
  redemption: "Le retour après la défaite",
  rise: "Une ascension",
  rivalry: "La revanche",
  homecoming: "À domicile",
  contrast: "Deux styles opposés",
  custom: "Angle libre",
};

const isSamba = (f: Fighter) => normalizeText(fighterName(f)) === "samba sima";
/** Nom dans un contexte positif : « le crack Samba Sima ». */
const positive = (f: Fighter) => (isSamba(f) ? `le crack ${fighterName(f)}` : fighterName(f));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Typographie française : insécable avant « : » (la phrase d'angle entre dans les textes). */
const COLON = `${String.fromCodePoint(0xa0)}:`;

export function proposeAngles(
  fighters: readonly Fighter[],
  facts: readonly CampaignFact[],
  options: { titleFight: boolean; city?: string },
): AngleProposal[] {
  const [a, b] = fighters;
  if (!a || !b) return [customAngle()];
  const of = (kind: CampaignFact["kind"], f?: Fighter) =>
    facts.filter((x) => x.kind === kind && (!f || x.fighterId === f.id));
  const name = (f: Fighter) => fighterName(f);
  const proposals: AngleProposal[] = [];
  const push = (type: StorylineAngleType, angle: string, used: CampaignFact[]) =>
    proposals.push({ type, label: ANGLE_LABELS[type], angle, facts: used });

  const champions = [a, b].filter((f) => of("champion", f).length);
  if (options.titleFight && champions.length === 1) {
    const champ = champions[0]!;
    const other = champ === a ? b : a;
    push("defense", `${cap(positive(champ))} remet sa ceinture en jeu face à ${positive(other)}.`, [
      ...of("champion", champ),
      ...of("title_fight"),
    ]);
  } else if (options.titleFight && champions.length === 0) {
    push(
      "title_quest",
      `Une ceinture, deux trajectoires${COLON} ${positive(a)} et ${positive(b)} se disputent le titre.`,
      of("title_fight"),
    );
  }

  const [expA, expB] = [of("experience", a)[0], of("experience", b)[0]];
  const prospects = [a, b].filter((f) => of("prospect", f).length);
  if (
    expA &&
    expB &&
    (Math.abs((expA.amount ?? 0) - (expB.amount ?? 0)) >= 5 || prospects.length === 1)
  ) {
    const [vet, young] = (expA.amount ?? 0) >= (expB.amount ?? 0) ? [a, b] : [b, a];
    const vetFacts = of("experience", vet);
    const youngFacts = of("experience", young);
    push(
      "veteran_vs_prospect",
      `L'expérience de ${positive(vet)} (${vetFacts[0]!.amount} combats) face à la montée de ${positive(young)} (${youngFacts[0]!.amount} combats).`,
      [...vetFacts, ...youngFacts, ...prospects.flatMap((f) => of("prospect", f))],
    );
  }

  for (const f of [a, b]) {
    const loss = of("last_loss", f)[0];
    // Contexte de défaite : jamais de « crack » (règle Samba Sima).
    if (loss) push("redemption", `${name(f)} retrouve la cage après sa ${loss.value}.`, [loss]);
  }
  for (const f of [a, b]) {
    const streak = of("streak", f)[0];
    if (streak && (streak.amount ?? 0) >= 3)
      push("rise", `${cap(positive(f))} arrive sur une série de ${streak.amount} victoires.`, [
        streak,
      ]);
  }
  const meeting = of("previous_meeting")[0];
  if (meeting)
    push("rivalry", `${name(a)} et ${name(b)} se retrouvent${COLON} ils sont ${meeting.value}.`, [
      meeting,
    ]);
  for (const f of [a, b]) {
    const home = of("home", f)[0];
    if (home && options.city)
      push("homecoming", `${cap(positive(f))} combat à domicile, à ${options.city}.`, [home]);
  }
  const [styleA, styleB] = [of("style", a)[0], of("style", b)[0]];
  if (styleA && styleB && styleA.value !== styleB.value) {
    const [striker, grappler] = styleA.value === "frappeur" ? [a, b] : [b, a];
    push(
      "contrast",
      `Le frappeur contre le lutteur${COLON} ${positive(striker)} face à ${positive(grappler)}.`,
      [styleA, styleB],
    );
  }

  // Trois propositions au plus, un seul angle par type.
  const unique = proposals.filter((p, i) => proposals.findIndex((q) => q.type === p.type) === i);
  return unique.length ? unique.slice(0, 3) : [customAngle()];
}

function customAngle(): AngleProposal {
  return { type: "custom", label: ANGLE_LABELS.custom, angle: "", facts: [] };
}
