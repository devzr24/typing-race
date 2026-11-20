import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

async function enterAsGuest(page: Page) {
  await page.goto("/login");
  await page.getByRole("tab", { name: "Invité", exact: true }).click();
  await page.getByLabel("Pseudo temporaire").fill("invite-e2e");
  await page.getByRole("button", { name: "Continuer en invité", exact: true }).click();
  await expect(page).toHaveURL("/");
}

async function registerAccount(page: Page) {
  const username = `inv-${crypto.randomUUID().slice(0, 12)}`;
  const password = "Keyclue-e2e-9!R7vQ2";
  await page.getByLabel("Nom d'utilisateur", { exact: true }).fill(username);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByLabel("Confirmer le mot de passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  return username;
}

test("invité → inscription avec retour aux salles → création d’une salle", async ({ page }) => {
  await enterAsGuest(page);
  const creation = page.getByRole("region", { name: "Nouvelle salle", exact: true });
  await expect(creation.getByText("Tu joues en invité. Crée un compte pour ouvrir une salle.", { exact: true })).toBeVisible();
  await expect(creation.getByRole("link", { name: "Se connecter", exact: true })).toHaveAttribute("href", "/login?next=%2Frooms");
  await creation.getByRole("link", { name: "Créer un compte", exact: true }).click();
  await expect(page).toHaveURL("/register?next=%2Frooms");
  await expect(page.getByRole("heading", { name: "Créer un compte", exact: true })).toBeVisible();
  await registerAccount(page);
  await expect(page).toHaveURL("/rooms");
  await expect(page.getByText("Tu joues en invité. Crée un compte pour ouvrir une salle.", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Créer une salle", exact: true }).click();
  await expect(page).toHaveURL(/\/rooms\/[A-HJ-NP-Z2-9]{6}$/);
});

test("invité → page de connexion et lien d’inscription accessibles", async ({ page }) => {
  await enterAsGuest(page);
  await page.goto("/login");
  await expect(page).toHaveURL("/login");
  await expect(page.getByRole("heading", { name: "Connexion", exact: true })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Créer un compte", exact: true })).toBeVisible();
});

test("invité → dossier → connexion avec retour au dossier", async ({ page }) => {
  await enterAsGuest(page);
  await page.goto("/dossier");
  await expect(page).toHaveURL("/login?next=%2Fdossier");
  await expect(page.getByRole("heading", { name: "Connexion", exact: true })).toBeVisible();
});

test("compte sans course → bienvenue à l’accueil", async ({ page }) => {
  await page.goto("/register");
  const username = await registerAccount(page);
  await expect(page).toHaveURL("/");
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toContainText(`Bienvenue, ${username}.`);
  await expect(heading).not.toContainText("Bon retour");
});
