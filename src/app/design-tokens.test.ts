import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const patterns = {
  hex: /#[\da-f]{3}(?:[\da-f]{5}|[\da-f]{3}|[\da-f])?(?![a-z\d-])/i,
  functions: /\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|hwb|color)\(/i,
  tailwind: /\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to|decoration|divide|shadow|accent|caret|placeholder)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to|decoration|divide|shadow|accent|caret|placeholder)-(?:white|black)\b/,
};

function detect(source: string, pattern: RegExp): string[] {
  return source.split(/\r?\n/).flatMap((line, index) =>
    pattern.test(line) ? [`${index + 1} — ${line.trim()}`] : [],
  );
}

const root = resolve("src");

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = join(directory, entry.name);
    if (file === join(root, "generated") || file === join(root, "app", "globals.css")) {
      return [];
    }
    if (entry.isDirectory()) return sourceFiles(file);
    return /\.(?:ts|tsx|css)$/.test(entry.name) && !entry.name.endsWith(".test.ts")
      ? [file]
      : [];
  });
}

describe("couleurs centralisées dans les jetons (ADR 0021)", () => {
  const sources = sourceFiles(root).map((file) => ({
    file: relative(process.cwd(), file).replaceAll("\\", "/"),
    content: readFileSync(file, "utf8"),
  }));

  for (const [rule, pattern] of Object.entries(patterns)) {
    it(`interdit les couleurs en dur : ${rule}`, () => {
      const violations = sources.flatMap(({ file, content }) =>
        detect(content, pattern).map((match) => `${file}:${match}`),
      );
      expect(
        violations,
        `${violations.join("\n")}\nutiliser un jeton de src/app/globals.css (ADR 0021)`,
      ).toEqual([]);
    });
  }

  it("détecte chaque motif et épargne les jetons et identifiants", () => {
    const examples = {
      hex: ["#abc", "#abcd", "#aabbcc", "#aabbccdd", "#ABCDEF"],
      functions: ["rgb(", "rgba(", "hsl(", "hsla(", "oklch(", "oklab(", "lab(", "lch(", "hwb(", "color("],
      tailwind: [
        ..."slate gray zinc neutral stone red orange amber yellow lime green emerald teal cyan sky blue indigo violet purple fuchsia pink rose"
          .split(" ").map((color) => `bg-${color}-500`),
        ..."bg text border ring outline fill stroke from via to decoration divide shadow accent caret placeholder"
          .split(" ").flatMap((prefix) => [`${prefix}-red-50`, `${prefix}-white`, `${prefix}-black`]),
        "hover:bg-cyan-500/50",
      ],
    };
    expect(Object.keys(patterns)).toEqual(Object.keys(examples));
    for (const rule of Object.keys(patterns) as (keyof typeof patterns)[]) {
      for (const example of examples[rule]) {
        expect(detect(example, patterns[rule]), `${rule}: ${example}`).toHaveLength(1);
      }
      expect(detect('href="#contenu" id="#abcdefg" #abc-def #abc12 #abcdef123 bg-cyan text-ink border-line', patterns[rule])).toEqual([]);
    }
  });
});
