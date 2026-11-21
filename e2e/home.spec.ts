import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

async function expectNoHorizontalScroll(page: Page) {
  await expect.poll(() => page.evaluate(() =>
    document.documentElement.scrollWidth <= document.documentElement.clientWidth
      && document.body.scrollWidth <= document.documentElement.clientWidth,
  )).toBe(true);
}

test("visiteur : les sections du cadre de l'accueil sont là", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Chaque course est une affaire." })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Les suspects" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Décrets de l’Agence" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 }).filter({ hasText: /attend\s+un agent/ })).toBeVisible();
  // Un seul bouton principal visible par zone : un lien de connexion pour le visiteur.
  await expect(page.getByRole("link", { name: "Faire une course", exact: true })).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Faire une course", exact: true })).toHaveCount(0);
});

test("visiteur : le bouton principal mène à la connexion, avec retour sur Jouer, sans erreur", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Faire une course", exact: true }).first().click();
  await expect(page).toHaveURL("/login?next=%2Frooms");
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
});

test("le champ de code est joignable depuis l'accueil", async ({ page }) => {
  await page.goto("/");
  const code = page.getByLabel("Tu as un code ?");
  await code.fill("zzzzzz");
  await expect(code).toHaveValue("zzzzzz");
  await expect(page.getByRole("button", { name: "Rejoindre", exact: true })).toBeEnabled();
  await expect(page.getByRole("link", { name: "Voir toutes les salles" })).toHaveAttribute("href", "/rooms");
});

test("fichier des suspects : sept fiches, nom et camp au clavier", async ({ page }) => {
  await page.goto("/");
  const picker = page.getByRole("group", { name: "Choisir un suspect" });
  await expect(picker.getByRole("button")).toHaveCount(7);
  const kei = picker.getByRole("button", { name: "Kei, Agence" });
  await expect(kei).toHaveAttribute("aria-pressed", "true");
  await kei.focus();
  await page.keyboard.press("ArrowRight");
  const pepin = picker.getByRole("button", { name: "Pépin, Cercle" });
  await expect(pepin).toBeFocused();
  await expect(pepin).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { level: 3, name: "Pépin" })).toBeVisible();
  await expect(page.getByText("10 à 20 mots/min")).toBeVisible();
  await page.keyboard.press("End");
  await expect(page.getByRole("heading", { level: 3, name: "Monsieur Corbeau" })).toBeVisible();
  await expect(page.getByText("Chef du Cercle")).toBeVisible();
});

test.describe("écran d'ouverture", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("à la première visite seulement, pas au rechargement ni sur une autre page", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator(".home-opening")).toHaveCount(0);
    await page.goto("/");
    const opening = page.locator(".home-opening");
    await expect(opening).toBeVisible();
    await expect(opening.getByText("Dossier ouvert")).toBeAttached();
    await expect(opening).toHaveAttribute("role", "status");
    // Superposé à la page déjà rendue : le titre est dans le DOM dès le départ.
    await expect(page.getByRole("heading", { level: 1 })).toBeAttached();
    await expect(opening).toBeHidden({ timeout: 3000 });
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator(".home-opening")).toHaveCount(0);
  });

  test("« Passer » et Échap ferment l'écran", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Passer", exact: true }).click();
    await expect(page.locator(".home-opening")).toHaveCount(0);
    await page.context().clearCookies();
    await page.goto("/");
    await expect(page.locator(".home-opening")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(".home-opening")).toHaveCount(0);
  });

  test("jamais en mode sans effets", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "fx", value: "off", url: baseURL ?? "http://localhost:3100" }]);
    await page.goto("/");
    await expect(page.locator(".home-opening")).toBeHidden();
  });
});

test("avec les effets : le décor suit le défilement", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const decor = page.locator(".home-hero-decor");
  const offset = () => decor.evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).m42);
  await expect(page.locator(".home-hero")).toBeVisible();
  await page.mouse.wheel(0, 300);
  await expect.poll(offset).toBeGreaterThan(0);
});

test("sans effets : logotype, bandeau, reflet et parallaxe restent immobiles", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "fx", value: "off", url: baseURL ?? "http://localhost:3100" }]);
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/\bfx-off\b/);
  await expect(page.locator(".home-wordmark")).toHaveText("KEYCLUE");
  const animations = await page.evaluate(() => {
    const name = (selector: string, pseudo?: string) => {
      const node = document.querySelector(selector);
      return node ? getComputedStyle(node, pseudo).animationName : "absent";
    };
    return [
      name(".home-ticker-track"),
      name(".home-sheen .button-primary", "::after"),
      name(".home-blink"),
    ];
  });
  expect(animations.every((value) => value === "none" || value === "absent")).toBe(true);
  await page.mouse.wheel(0, 300);
  await expect(page.locator(".home-hero-decor")).toHaveCSS("transform", "none");
  await expect(page.locator(".home-hero-kei")).toHaveCSS("transform", "none");
  // Le bandeau, s'il y a des dépêches, devient une liste statique sans bouton pause.
  if (await page.locator(".home-ticker").count()) {
    await expect(page.getByRole("button", { name: "Pause du bandeau" })).toBeHidden();
  }
});

test("bandeau des dépêches : liste lisible et bouton pause", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  test.skip(await page.locator(".home-ticker").count() === 0, "Aucune course terminée : le bandeau est masqué.");
  const list = page.getByRole("list", { name: "Dépêches de l’Agence" });
  await expect(list.getByRole("listitem").first()).toContainText(/boucle l’affaire à \d+ mots\/min/);
  const pause = page.getByRole("button", { name: "Pause du bandeau" });
  await expect(pause).toHaveAttribute("aria-pressed", "false");
  const box = await pause.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  await pause.click();
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".home-ticker-track")).toHaveCSS("animation-play-state", "paused");
  // Aucun code de salle dans les dépêches : seulement un numéro d'affaire.
  await expect(list).not.toContainText(/\b[A-HJ-NP-Z2-9]{6}\b/);
});

test("360 px : l'accueil ne déborde pas", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.getByRole("heading", { level: 2, name: "Les suspects" }).scrollIntoViewIfNeeded();
  await expectNoHorizontalScroll(page);
});
