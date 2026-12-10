import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readTokens } from "@/lib/design/contrast";
import { SHADCN_COLOR_TOKENS, sobrietyViolations } from "@/lib/design/sobriety";

const ROOT = process.cwd();
const css = readFileSync(path.join(ROOT, "app/globals.css"), "utf8");

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return tsxFiles(full);
    return name.endsWith(".tsx") ? [full] : [];
  });
}

function tsxOrTsFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return tsxOrTsFiles(full);
    return /\.tsx?$/.test(name) ? [full] : [];
  });
}

const rulesOf = (source: string) => sobrietyViolations(source, "x.tsx").map((v) => v.rule);

describe("règles de sobriété (refonte, section 10)", () => {
  it("repère dégradés, ombres larges, halos et flous", () => {
    expect(rulesOf('<div className="bg-linear-to-r from-red-500" />')).toEqual(["degrade"]);
    expect(rulesOf('<div className="bg-gradient-to-b" />')).toEqual(["degrade"]);
    expect(rulesOf('<div className="hover:shadow-xl shadow-2xl" />')).toEqual([
      "ombre-large",
      "ombre-large",
    ]);
    expect(rulesOf('<img className="drop-shadow-[0_0_8px_red]" />')).toEqual(["ombre-large"]);
    expect(rulesOf('<div className="backdrop-blur-md" />')).toEqual(["flou"]);
    expect(rulesOf('<div className="blur-[2px]" />')).toEqual(["flou"]);
  });

  it("refuse un bouton plein `bg-destructive`, accepte une teinte légère", () => {
    expect(rulesOf('<button className="bg-destructive text-white" />')).toEqual([
      "bouton-destructif",
    ]);
    expect(rulesOf('<button className="hover:bg-destructive/90" />')).toEqual([
      "bouton-destructif",
    ]);
    expect(rulesOf('<li className="focus:bg-destructive/10 text-destructive" />')).toEqual([]);
  });

  it("refuse les coins continus et les cases à cocher à la couleur du mode (R7)", () => {
    expect(rulesOf('<div className="rounded-xl bg-card squircle" />')).toEqual(["coins-continus"]);
    expect(rulesOf('<input className="accent-[var(--accent)]" />')).toEqual(["case-coloree"]);
    expect(rulesOf('<input className="accent-[var(--live-fill)]" />')).toEqual(["case-coloree"]);
    expect(rulesOf('<input className="size-4 accent-[var(--label)]" />')).toEqual([]);
    expect(rulesOf('<span className="text-accent-text accent-transition" />')).toEqual([]);
  });

  it("laisse passer ce qui n'est pas un effet", () => {
    const fine = [
      '<div className="shadow-sm shadow-float border border-separator" />',
      "input.blur();",
      "<input onBlur={close} />",
      '<p className="text-destructive">Erreur</p>',
    ];
    for (const source of fine) expect(rulesOf(source)).toEqual([]);
  });

  it("les aperçus des réseaux peuvent ombrer un texte posé sur une image", () => {
    const source = '<div className="text-white drop-shadow" />';
    expect(sobrietyViolations(source, "components/preview/TikTokPreview.tsx")).toEqual([]);
    expect(sobrietyViolations(source, "components/studio/StudioPage.tsx")).toHaveLength(1);
  });

  it("donne la ligne de chaque violation", () => {
    const [violation] = sobrietyViolations('a\n<div className="shadow-lg" />', "x.tsx");
    expect(violation).toMatchObject({ line: 2, rule: "ombre-large", match: "shadow-lg" });
  });

  it("aucun composant de l'application ne les utilise", () => {
    const files = [...tsxFiles(path.join(ROOT, "components")), ...tsxFiles(path.join(ROOT, "app"))];
    expect(files.length).toBeGreaterThan(50);
    const violations = files.flatMap((file) =>
      sobrietyViolations(
        readFileSync(file, "utf8"),
        path.relative(ROOT, file).split(path.sep).join("/"),
      ),
    );
    expect(violations).toEqual([]);
  });
});

describe("primitives tierces (refonte R7)", () => {
  // Les écrans passent par `components/ui/` : un menu, une fenêtre ou une palette écrits
  // directement sur la bibliothèque échappent au restylage commun. `toast` enveloppe `sonner`.
  const PRIMITIVES = /from "(?:radix-ui|vaul|cmdk|sonner)"/;
  const ALLOWED = ["components/ui/", "stores/toast.store.ts"];

  it("ne sont importées que par components/ui et l'enveloppe des bannières", () => {
    const files = ["components", "app", "lib", "hooks", "stores"].flatMap((dir) =>
      tsxOrTsFiles(path.join(ROOT, dir)),
    );
    const direct = files
      .map((file) => path.relative(ROOT, file).split(path.sep).join("/"))
      .filter((file) => !ALLOWED.some((prefix) => file.startsWith(prefix)))
      .filter((file) => PRIMITIVES.test(readFileSync(path.join(ROOT, file), "utf8")));
    expect(direct).toEqual([]);
  });
});

describe("tokens lus par les composants shadcn/ui v4", () => {
  const theme = readTokens(css, "@theme inline");

  it.each(SHADCN_COLOR_TOKENS)("--color-%s est défini", (name) => {
    expect(theme[`color-${name}`]).toBeDefined();
  });

  it("le survol de la sidebar est neutre, pas la couleur du mode", () => {
    expect(theme["color-sidebar-accent"]).toBe("var(--fill)");
    expect(theme["color-sidebar-primary"]).toBe("var(--accent-fill)");
  });

  it("`destructive` reste une couleur de texte lisible", () => {
    expect(theme["color-destructive"]).toBe("var(--danger-text)");
  });
});
