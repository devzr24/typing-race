// Captures d'écran pour juger l'interface (agent `ui-designer`, skill `ui-captures`).
// Usage : npx tsx .claude/scripts/ui-captures.ts <dossier de sortie> [base] [chemins…] [--formats a,b] [--viewport]
// Exemple : npx tsx .claude/scripts/ui-captures.ts ./shots http://127.0.0.1:3200 /login --formats bureau-dark,mobile-dark
// Formats : bureau-dark, bureau-light, mobile-dark, mobile-light (défaut : les trois premiers).
// --viewport : seulement la partie visible au lieu de la page entière (images plus légères).
// Sous Git Bash, préfixer par MSYS_NO_PATHCONV=1 (sinon « / » devient un chemin Windows).
// Pages publiques en GET seulement : aucune connexion, aucun formulaire envoyé.
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
const viewportOnly = args.includes("--viewport");
const formatsIndex = args.indexOf("--formats");
const formatsArg = formatsIndex >= 0 ? args[formatsIndex + 1] : undefined;
const positional = args.filter((arg, index) => !arg.startsWith("--") && (formatsIndex < 0 || index !== formatsIndex + 1));
const [out = "shots", base = "http://localhost:3000", ...rest] = positional;
const paths = rest.length > 0 ? rest : ["/", "/rooms", "/login", "/register", "/page-inexistante"];

const sizes = { bureau: { width: 1440, height: 900 }, mobile: { width: 360, height: 800 } } as const;
const formats = (formatsArg ?? "bureau-dark,bureau-light,mobile-dark").split(",").map((format) => {
  const [size, theme] = format.split("-") as [keyof typeof sizes, "dark" | "light"];
  if (!(size in sizes) || (theme !== "dark" && theme !== "light")) throw new Error(`Format inconnu : ${format}`);
  return { size, theme };
});

async function main() {
  const browser = await chromium.launch();
  for (const { size, theme } of formats) {
    const context = await browser.newContext({ viewport: sizes[size], locale: "fr-FR", colorScheme: theme });
    await context.addCookies([{ name: "theme", value: theme, url: base }]);
    const page = await context.newPage();
    for (const path of paths) {
      await page.goto(base + path, { waitUntil: "networkidle" });
      const file = `${out}/${size}-${theme}${path.replace(/\//g, "_")}.png`;
      await page.screenshot({ path: file, fullPage: !viewportOnly });
      console.log(file);
    }
    await context.close();
  }
  await browser.close();
}

void main();
