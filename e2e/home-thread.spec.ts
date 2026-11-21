import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
  await page.emulateMedia({ reducedMotion: "no-preference" });
});

test("le fil de l'affaire montre ses quatre pièces", async ({ page }) => {
  await page.goto("/");
  const thread = page.getByRole("region", { name: "Quatre pièces, une seule nuit." });
  for (const title of ["Le briefing", "Le face-à-face", "La poursuite", "La révélation"]) {
    await thread.getByRole("heading", { level: 3, name: title }).scrollIntoViewIfNeeded();
    await expect(thread.getByRole("heading", { level: 3, name: title })).toBeVisible();
  }
  await thread.getByText("En cours", { exact: true }).scrollIntoViewIfNeeded();
  await expect(thread.getByText("En cours", { exact: true })).toBeVisible();
  await expect(thread.getByRole("img", { name: /Face-à-face : Kei de l’Agence/ })).toBeVisible();
  await expect(thread.getByRole("img", { name: /Trois cases/ })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("poursuite jouable : la mauvaise lettre bloque, la bonne la débloque, Échap recommence", async ({ page }) => {
  await page.goto("/");
  const field = page.getByLabel("Zone de frappe de la démonstration");
  await field.scrollIntoViewIfNeeded();
  const text = (await page.locator(".home-chase p.sr-only").textContent())!;
  expect(text.length).toBeGreaterThan(40);
  // Aucun appel serveur pendant la partie.
  const requests: string[] = [];
  page.on("request", (request) => { if (request.method() !== "GET") requests.push(request.url()); });
  await field.focus();
  const wrong = text[0] === "x" ? "y" : "x";
  await page.keyboard.type(wrong);
  const alert = page.getByRole("alert").filter({ hasText: "Mauvaise lettre : corrige-la pour avancer." });
  await expect(alert).toBeVisible();
  await expect(page.locator(".home-lane").first()).toHaveAttribute("aria-valuenow", "0");
  await page.keyboard.type(text[0]);
  await expect(alert).toBeHidden();
  await page.keyboard.type(text.slice(1, 6), { delay: 20 });
  await expect(page.locator(".home-lane").first()).not.toHaveAttribute("aria-valuenow", "0");
  await page.keyboard.press("Escape");
  await expect(page.locator(".home-lane").first()).toHaveAttribute("aria-valuenow", "0");
  expect(requests).toEqual([]);
});

test("poursuite jouable : terminer le texte affiche le résultat tamponné, puis Recommencer rejoue", async ({ page }) => {
  await page.goto("/");
  const field = page.getByLabel("Zone de frappe de la démonstration");
  await field.scrollIntoViewIfNeeded();
  const text = (await page.locator(".home-chase p.sr-only").textContent())!;
  await field.focus();
  await page.keyboard.type(text, { delay: 5 });
  const result = page.locator(".home-result");
  await expect(result).toBeVisible();
  await expect(result.getByText("Affaire résolue !")).toBeVisible();
  await result.getByRole("button", { name: "Recommencer" }).click();
  await expect(result).toBeHidden();
  await expect(page.locator(".home-lane").first()).toHaveAttribute("aria-valuenow", "0");
});

test("« Rejouer la scène » et « Rejouer les cases » relancent les animations", async ({ page }) => {
  await page.goto("/");
  const arena = page.locator(".home-faceoff .face-off-arena");
  await arena.scrollIntoViewIfNeeded();
  await expect(page.locator(".home-faceoff .face-off-count")).toHaveText("3");
  await page.getByRole("button", { name: "Rejouer la scène" }).click();
  await expect(page.locator(".home-faceoff .face-off-count")).toHaveText("3");
  await expect(page.locator(".home-faceoff .face-off-vs")).toHaveText("VS");
  const panels = page.locator(".home-reveal .reveal-panel");
  await panels.first().scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Rejouer les cases" }).click();
  await expect(panels).toHaveCount(3);
  await expect(page.locator(".home-reveal .reveal-final-stamp")).toHaveText("Affaire résolue !");
});

test("sans effets, rien ne s'anime dans le fil et les scènes restent lisibles", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "fx", value: "off", url: baseURL! }]);
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/fx-off/);
  const animated = await page.evaluate(() => [
    ".home-thread-fill", ".home-thread-run", ".home-fiche", ".home-stamp", ".face-off-camp", ".face-off-vs", ".face-off-burst", ".home-runner",
  ].map((selector) => {
    const element = document.querySelector(selector);
    return element ? [selector, getComputedStyle(element).animationName] : [selector, "absent"];
  }).filter(([, name]) => name !== "none"));
  expect(animated).toEqual([]);
  await page.locator(".home-faceoff").scrollIntoViewIfNeeded();
  await expect(page.locator(".home-faceoff .face-off-arena")).toBeVisible();
  await expect(page.locator(".home-faceoff .face-off-count")).toHaveCount(0);
  await expect(page.locator(".home-thread-dot")).toBeHidden();
});

test("la carte de détective d'un visiteur est marquée « Exemple »", async ({ page }) => {
  await page.goto("/");
  const section = page.getByRole("region", { name: "La carte de détective" });
  await section.scrollIntoViewIfNeeded();
  await expect(section.getByText("Exemple", { exact: true })).toBeVisible();
  await expect(section.getByText("Agent modèle")).toBeVisible();
  await expect(section.getByRole("link", { name: "Ouvrir mon dossier" })).toHaveCount(0);
});
