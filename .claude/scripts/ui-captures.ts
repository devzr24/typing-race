// Captures d'écran pour juger l'interface (agent `ui-designer`).
// Usage : npx tsx .claude/scripts/ui-captures.ts <dossier de sortie> [base] [chemins…]
// Exemple : npx tsx .claude/scripts/ui-captures.ts ./shots http://localhost:3000 / /rooms /login
// Sous Git Bash, préfixer par MSYS_NO_PATHCONV=1 (sinon « / » devient un chemin Windows).
// Pages publiques en GET seulement : aucune connexion, aucun formulaire envoyé.
import { chromium } from "@playwright/test";

const [out = "shots", base = "http://localhost:3000", ...rest] = process.argv.slice(2);
const paths = rest.length > 0 ? rest : ["/", "/rooms", "/login", "/register", "/page-inexistante"];

const viewports = [
  { name: "bureau", viewport: { width: 1440, height: 900 }, themes: ["dark", "light"] },
  { name: "mobile", viewport: { width: 360, height: 800 }, themes: ["dark"] },
] as const;

async function main() {
  const browser = await chromium.launch();
  for (const { name, viewport, themes } of viewports) {
    for (const theme of themes) {
      const context = await browser.newContext({ viewport, locale: "fr-FR", colorScheme: theme });
      await context.addCookies([{ name: "theme", value: theme, url: base }]);
      const page = await context.newPage();
      for (const path of paths) {
        await page.goto(base + path, { waitUntil: "networkidle" });
        const file = `${out}/${name}-${theme}${path.replace(/\//g, "_")}.png`;
        await page.screenshot({ path: file, fullPage: true });
        console.log(file);
      }
      await context.close();
    }
  }
  await browser.close();
}

void main();
