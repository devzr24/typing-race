import { expect, test, type Page } from "@playwright/test";

async function continueAsGuest(page: Page, pseudo: string) {
  await page.goto("/login?next=%2Frooms");
  await page.getByRole("tab", { name: "Invité", exact: true }).click();
  await page.getByLabel("Pseudo temporaire").fill(pseudo);
  await page.getByRole("button", { name: "Continuer en invité", exact: true }).click();
  await expect(page).toHaveURL("/rooms");
}

async function registerHost(page: Page) {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.26.${octet()}.${octet()}` });
  await page.goto("/register");
  await page.getByLabel("Nom d'utilisateur", { exact: true }).fill(`clarte-${crypto.randomUUID().slice(0, 18)}`);
  await page.getByLabel("Mot de passe", { exact: true }).fill("Password-e2e-123");
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/rooms");
}

test("visiteur : ligne d'aide et lien de connexion, pas de formulaire de création", async ({ page }) => {
  await page.goto("/rooms");
  await expect(page.getByRole("button", { name: "Créer une salle" })).toHaveCount(0);
  await expect(page.getByText("Connecte-toi avec un compte pour ouvrir une salle.")).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Aller à la page de connexion" })).toHaveAttribute("href", "/login?next=%2Frooms");
});

test("invité : ligne d'aide et lien d'inscription, pas de formulaire de création", async ({ page }) => {
  await continueAsGuest(page, "clarte-invite");
  await expect(page.getByRole("button", { name: "Créer une salle" })).toHaveCount(0);
  await expect(page.getByText("Crée un compte pour ouvrir ta propre salle.")).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Créer un compte" })).toHaveAttribute("href", "/register?next=%2Frooms");
});

test("transfert d'hôte annoncé et fiche de salle compacte", async ({ browser }) => {
  const hostContext = await browser.newContext();
  const playerContext = await browser.newContext();
  const host = await hostContext.newPage();
  const player = await playerContext.newPage();
  try {
    await registerHost(host);
    await host.getByRole("button", { name: "Créer une salle" }).click();
    await expect(host).toHaveURL(/\/rooms\/[A-HJ-NP-Z2-9]{6}$/);
    const code = host.url().split("/rooms/")[1];

    await continueAsGuest(player, "clarte-joueur");
    const card = player.getByRole("listitem").filter({ has: player.getByRole("heading", { name: code, exact: true }) });
    await expect(card).toContainText("1 / 8");
    const heading = card.getByRole("heading", { name: code, exact: true });
    const stamp = card.getByText("En attente", { exact: true });
    const headingBox = await heading.boundingBox();
    const stampBox = await stamp.boundingBox();
    expect(Math.abs((headingBox?.y ?? 0) - (stampBox?.y ?? 99999))).toBeLessThan(30);
    await expect(card.getByText(/^1 \/ 8 · .+ · .+ · \d+ mots · .+$/)).toBeVisible();

    await player.getByLabel("Rejoindre avec un code", { exact: true }).fill(code);
    await player.locator("form").filter({ has: player.getByLabel("Rejoindre avec un code", { exact: true }) })
      .getByRole("button", { name: "Rejoindre", exact: true }).click();
    await expect(player).toHaveURL(`/rooms/${code}`);
    await expect(host.getByRole("heading", { name: "Participants (2)" })).toBeVisible();
    await expect(player.getByText("Tu es maintenant l’hôte")).toHaveCount(0);

    await host.getByRole("button", { name: "Quitter la salle" }).click();
    await expect(host).toHaveURL("/rooms");
    await expect(player.getByRole("status").filter({ hasText: "Tu es maintenant l’hôte" })).toBeVisible();
  } finally {
    await hostContext.close();
    await playerContext.close();
  }
});
