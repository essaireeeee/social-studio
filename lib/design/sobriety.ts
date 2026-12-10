/**
 * Règles de sobriété de la refonte (docs/refonte/PLAN.md, section 10) : les effets qui donnent
 * un air « fait par une IA » n'entrent pas dans les composants. Logique pure : le test lit les
 * fichiers et applique ces règles.
 */

export interface SobrietyRule {
  id: string;
  pattern: RegExp;
  reason: string;
  /** Préfixes de chemins exemptés, chacun avec sa raison dans le commentaire de la règle. */
  exempt?: string[];
}

export interface SobrietyViolation {
  file: string;
  line: number;
  rule: string;
  match: string;
}

export const SOBRIETY_RULES: SobrietyRule[] = [
  {
    id: "degrade",
    pattern: /(?<![\w-])bg-(?:gradient|linear|radial|conic)-[\w[\]-]*/g,
    reason: "Pas de dégradé : surfaces plates.",
  },
  {
    id: "ombre-large",
    pattern: /(?<![\w-])(?:shadow-(?:lg|xl|2xl)|drop-shadow(?:-[\w[\]]+)?)(?![\w-])/g,
    reason:
      "Pas d'ombre large ni de halo : bordure de 1 px, ou `shadow-float` pour un élément flottant.",
    // Les aperçus imitent le rendu des réseaux : texte blanc ombré posé sur une image.
    exempt: ["components/preview/"],
  },
  {
    id: "flou",
    pattern:
      /(?<![\w-])(?:backdrop-blur(?:-[\w[\]]+)?|blur-(?:xs|sm|md|lg|xl|2xl|3xl|\[[^\]]*\]))(?![\w-])/g,
    reason:
      "Flou réservé à la classe `bar-material` (barre de navigation, tab bar, fond des sheets).",
  },
  {
    id: "bouton-destructif",
    // Les teintes légères (`/5` à `/20`) restent permises : fond de ligne derrière `text-destructive`.
    pattern: /(?<![\w-])bg-destructive(?!\/(?:5|10|15|20)(?!\d))(?![\w-])/g,
    reason:
      "`destructive` est une couleur de texte : un bouton plein utilise `bg-danger-fill` (libellé blanc lisible en Nuit).",
  },
  {
    id: "coins-continus",
    pattern: /(?<![\w-])squircle(?![\w-])/g,
    reason:
      "Plus de coins continus iOS (refonte R7) : `rounded-*` et bordure de 1 px, comme les primitives de `components/ui/`.",
  },
  {
    id: "case-coloree",
    pattern: /(?<![\w-])accent-\[var\(--(?:accent|live|daily)[\w-]*\)\]/g,
    reason:
      "Case à cocher neutre (refonte R7) : `accent-[var(--label)]`. La couleur du mode est réservée à l'action principale.",
  },
];

/** Violations d'un fichier source, avec leur numéro de ligne (1 = première ligne). */
export function sobrietyViolations(source: string, file: string): SobrietyViolation[] {
  const violations: SobrietyViolation[] = [];
  const lines = source.split("\n");
  lines.forEach((text, index) => {
    for (const rule of SOBRIETY_RULES) {
      if (rule.exempt?.some((prefix) => file.startsWith(prefix))) continue;
      for (const match of text.matchAll(rule.pattern)) {
        violations.push({ file, line: index + 1, rule: rule.id, match: match[0] });
      }
    }
  });
  return violations;
}

/**
 * Noms de couleurs que lisent les composants shadcn/ui v4. Chacun doit exister dans le bloc
 * `@theme inline` de `app/globals.css` avant qu'un composant ne soit porté.
 */
export const SHADCN_COLOR_TOKENS = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "muted",
  "muted-foreground",
  "accent",
  "accent-foreground",
  "destructive",
  "border",
  "input",
  "ring",
  "sidebar",
  "sidebar-foreground",
  "sidebar-primary",
  "sidebar-primary-foreground",
  "sidebar-accent",
  "sidebar-accent-foreground",
  "sidebar-border",
  "sidebar-ring",
] as const;
