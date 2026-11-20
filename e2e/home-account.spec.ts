import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

test("visiteur sur l’accueil → partie rapide → invité → salle ou aucune salle", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Faire une course", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Connecte-toi ou continue en invité pour jouer.");
  await page.getByRole("main").getByRole("link", { name: "Aller à la page de connexion" }).first().click();
  await expect(page).toHaveURL("/login?next=%2Frooms");
  await expect(page.getByText("Une convocation vous attend : connectez-vous pour la rejoindre.")).toHaveCount(0);
  await page.getByRole("tab", { name: "Invité", exact: true }).click();
  await page.getByLabel("Pseudo temporaire").fill("rapide-e2e");
  await page.getByRole("button", { name: "Continuer en invité", exact: true }).click();
  await expect(page).toHaveURL("/rooms");
  await page.getByRole("button", { name: "Faire une course", exact: true }).click();
  await expect.poll(async () => /\/rooms\/[A-HJ-NP-Z2-9]{6}$/.test(page.url()) ||
    await page.getByRole("alert").filter({ hasText: "Aucune salle publique n’est disponible pour le moment." }).isVisible(),
  ).toBe(true);
});

test("onglets au clavier, erreur OAuth et retour conservé jusqu’à l’inscription", async ({ page }) => {
  const next = "/rooms/ABC234";
  await page.goto(`/login?next=${encodeURIComponent(next)}&error=AccessDenied`);
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("Une convocation vous attend : connectez-vous pour la rejoindre.");
  await expect(page.getByRole("button", { name: "Continuer avec GitHub" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuer avec Discord" })).toBeVisible();
  const account = page.getByRole("tab", { name: "Compte", exact: true });
  const guest = page.getByRole("tab", { name: "Invité", exact: true });
  await account.focus();
  await page.keyboard.press("ArrowRight");
  await expect(guest).toBeFocused();
  await expect(guest).toHaveAttribute("aria-selected", "true");
  await expect(page.getByLabel("Pseudo temporaire")).toBeVisible();
  await expect(page.getByLabel("Nom d'utilisateur", { exact: true })).toBeHidden();
  await page.keyboard.press("Home");
  await expect(account).toBeFocused();
  await expect(page.getByLabel("Nom d'utilisateur", { exact: true })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Créer un compte", exact: true }).click();
  await expect(page).toHaveURL(`/register?next=${encodeURIComponent(next)}`);
  await expect(page.getByRole("status")).toHaveText("Une convocation vous attend : connectez-vous pour la rejoindre.");
  await expect(page.getByRole("main").getByRole("link", { name: "Se connecter", exact: true })).toHaveAttribute("href", `/login?next=${encodeURIComponent(next)}`);
});

test("convocation invalide : erreur annoncée et formulaire utilisable à 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/invite/invalide-e2e");
  await page.getByRole("tab", { name: "Invité", exact: true }).click();
  await page.getByLabel("Pseudo temporaire").fill("convocation-e2e");
  await page.getByRole("button", { name: "Continuer en invité", exact: true }).click();
  await expect(page).toHaveURL("/invite/invalide-e2e");
  await expect(page.getByRole("heading", { level: 1, name: "Convocation — invitation à une salle" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Ce lien d’invitation est invalide, révoqué ou utilisé par une autre personne ou adresse IP.");
  await expect(page.getByRole("checkbox", { name: "Rejoindre comme spectateur" })).toBeVisible();
  await page.getByRole("button", { name: "Rejoindre", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const locale of ["fr-FR", "en-US"]) {
  test.describe(`pages de secours — ${locale}`, () => {
    test.use({ locale, viewport: { width: 360, height: 740 } });
    test("404 avec Kei et retour à l’accueil sans débordement", async ({ page }) => {
      const french = locale === "fr-FR";
      await page.goto("/page-inconnue-e2e");
      await expect(page.getByRole("heading", { level: 1, name: french ? "Cette page a disparu" : "This page has disappeared" })).toBeVisible();
      // Kei une seule fois : l'icône de sa bulle, plus de buste en doublon.
      await expect(page.getByRole("main").locator('img[src*="kei-icone"]')).toHaveCount(1);
      await expect(page.getByRole("main").locator('img[src*="kei-reflexion"]')).toHaveCount(0);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.getByRole("link", { name: french ? "Retour à l'accueil" : "Back to home", exact: true }).click();
      await expect(page).toHaveURL("/");
    });
  });
}
