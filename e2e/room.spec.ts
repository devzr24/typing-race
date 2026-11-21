import { expect, test, type Page } from "@playwright/test";
import { openRoomRules } from "./helpers/race";

/** Depuis l'accueil : page de connexion → « Continuer en invité » → retour à l'accueil. */
async function continueAsGuest(page: Page, pseudo = "invite-e2e") {
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "Connexion" }).click();
  await page.getByRole("tab", { name: "Invité", exact: true }).click();
  await page.getByLabel("Pseudo temporaire").fill(pseudo);
  await page.getByRole("button", { name: "Continuer en invité" }).click();
  await expect(page).toHaveURL("/");
  await page.getByRole("banner").getByRole("button", { name: pseudo, exact: true }).click();
  const account = page.getByRole("region", { name: "Menu de compte", exact: true });
  await expect(account.getByText("(invité)", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(account).toBeHidden();
}

async function registerHost(page: Page) {
  // Chaque hôte a sa propre adresse de test, y compris lors des relances.
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.25.${octet()}.${octet()}` });
  await page.goto("/register");
  await page.getByLabel("Nom d'utilisateur", { exact: true }).fill(`hote-${crypto.randomUUID().slice(0, 18)}`);
  await page.getByLabel("Mot de passe", { exact: true }).fill("Password-e2e-123");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL("/");
}

async function createRoom(page: Page): Promise<string> {
  await page.getByRole("button", { name: "Créer une salle" }).click();
  await expect(page).toHaveURL(/\/rooms\/[A-HJ-NP-Z2-9]{6}$/);
  return page.url().split("/rooms/")[1];
}

// Une seule inscription pour les deux vérifications : la limite est de 5 inscriptions par heure et par IP.
test("accueil → inscription → créer une salle → le code s'affiche → l'hôte ajoute et retire Onyx", async ({ page }) => {
  await registerHost(page);
  const code = await createRoom(page);

  await expect(page.getByRole("main").getByText(code, { exact: true })).toBeVisible();
  await expect(page.getByText(code, { exact: true }).first()).toBeAttached();
  await expect(page.getByRole("button", { name: "Copier" })).toBeVisible();
  await expect(page.getByText("En direct")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Participants (1)" })).toBeVisible();
  await expect(page.getByText("hôte", { exact: true })).toBeVisible();

  const card = page.locator(".opponent-card").filter({ hasText: "Onyx" });
  const counter = card.locator(".tabular-nums");
  const teammate = page.getByRole("listitem").filter({ hasText: "Onyx" });
  const remove = card.getByRole("button", { name: "Retirer Onyx (bot Expert)", exact: true });
  await expect(counter).toHaveText("0");
  await expect(remove).toBeDisabled();
  await card.getByRole("button", { name: "Ajouter Onyx (bot Expert)", exact: true }).click();
  await expect(counter).toHaveText("1");
  await expect(card.getByText("Dans l'équipe", { exact: true })).toBeVisible();
  await expect(teammate).toBeVisible();
  await expect(page.locator('[aria-live="polite"]').filter({ hasText: "Onyx rejoint le Cercle" })).toHaveText("Onyx rejoint le Cercle");
  await remove.click();
  await expect(counter).toHaveText("0");
  await expect(card.getByText("Dans l'équipe", { exact: true })).toHaveCount(0);
  await expect(teammate).toHaveCount(0);
  await expect(remove).toBeDisabled();
});

test("fermer la salle demande confirmation et restaure le focus après annulation", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.24.${Math.floor(Math.random() * 254) + 1}.${Math.floor(Math.random() * 254) + 1}` });
  await registerHost(page);
  const code = await createRoom(page);
  const close = page.getByRole("button", { name: "Fermer la salle", exact: true });
  const dialog = page.getByRole("dialog", { name: "Fermer la salle ?", exact: true });
  const cancel = dialog.getByRole("button", { name: "Annuler", exact: true });
  await close.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleDescription("Tous les joueurs seront renvoyés à la liste des salles.");
  await expect(cancel).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await cancel.click();
  await expect(dialog).not.toBeVisible();
  await expect(close).toBeFocused();
  await expect(page).toHaveURL(`/rooms/${code}`);
  await expect(page.getByRole("heading", { name: "Participants (1)" })).toBeVisible();
  await close.click();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(close).toBeFocused();
  await expect(page.getByRole("heading", { name: "Participants (1)" })).toBeVisible();
  await close.click();
  await page.mouse.click(1, 1);
  await expect(dialog).not.toBeVisible();
  await expect(close).toBeFocused();
  await close.click();
  await dialog.getByRole("button", { name: "Fermer la salle", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Cette salle a été fermée.");
});

test("une invitation ouverte déconnecté mène à la salle après connexion en invité", async ({ page: host, browser }) => {
  const context = await browser.newContext();
  try {
    await host.setExtraHTTPHeaders({ "x-forwarded-for": `10.23.${Math.floor(Math.random() * 254) + 1}.${Math.floor(Math.random() * 254) + 1}` });
    await registerHost(host);
    const code = await createRoom(host);
    await expect(host.getByText("En direct", { exact: true })).toBeVisible();
    await host.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await host.locator("summary").filter({ hasText: "Inviter des joueurs" }).click();
    await host.getByRole("button", { name: "Générer les liens", exact: true }).click();
    await host.getByRole("listitem").filter({ hasText: "Invitation 1" }).getByRole("button", { name: "Copier", exact: true }).click();
    await expect(host.getByText("Copié !", { exact: true })).toBeVisible();
    const invitation = await host.evaluate(() => navigator.clipboard.readText());
    expect(new URL(invitation).pathname).toMatch(/^\/invite\//);
    const player = await context.newPage();
    await player.goto(invitation);
    await expect(player).toHaveURL(`/login?next=${encodeURIComponent(new URL(invitation).pathname)}`);
    await expect(player.getByText("Une convocation vous attend : connectez-vous pour la rejoindre.")).toBeVisible();
    await player.getByRole("tab", { name: "Invité", exact: true }).click();
    await player.getByLabel("Pseudo temporaire").fill("convocation-e2e");
    await player.getByRole("button", { name: "Continuer en invité", exact: true }).click();
    await expect(player).toHaveURL(`/rooms/${code}`);
    await expect(host.getByRole("heading", { name: "Participants (2)" })).toBeVisible();
  } finally {
    await context.close();
  }
});

test("l'ancienne adresse de salle redirige de façon permanente", async ({ request }) => {
  const response = await request.get("/room/ABCD", { maxRedirects: 0 });
  expect(response.status()).toBe(308);
  expect(response.headers().location).toBe("/rooms/ABCD");
});

test("l'ancienne adresse d'historique conserve la page", async ({ request }) => {
  const response = await request.get("/history?page=3", { maxRedirects: 0 });
  expect(response.status()).toBe(308);
  expect(response.headers().location).toBe("/dossier/archives?page=3");
});

test("deux navigateurs : arrivée et départ visibles en direct chez l'hôte", async ({ browser }) => {
  const hostContext = await browser.newContext();
  const playerContext = await browser.newContext();
  const host = await hostContext.newPage();
  const player = await playerContext.newPage();

  await registerHost(host);
  await host.getByRole("radio", { name: "Spectateur seulement" }).check();
  const code = await createRoom(host);
  await expect(host.getByText("En direct")).toBeVisible();

  // Le joueur rejoint avec le code tapé en minuscules.
  await continueAsGuest(player, "joueur-e2e");
  await player.getByLabel("Rejoindre avec un code").fill(code.toLowerCase());
  await player.getByRole("button", { name: "Rejoindre" }).click();
  await expect(player).toHaveURL(`/rooms/${code}`);

  await expect(host.getByText("spectateur", { exact: true })).toBeVisible();
  await expect(player.getByText("spectateur", { exact: true })).toBeVisible();
  await expect(player.getByRole("listitem").filter({ hasText: "joueur-e2e" }).getByText("spectateur", { exact: true })).toHaveCount(0);

  // Sans recharger la page, l'hôte voit le joueur arriver…
  await expect(host.getByRole("heading", { name: "Participants (2)" })).toBeVisible();
  await expect(host.getByText("joueur-e2e")).toBeVisible();

  // …puis repartir.
  await player.getByRole("button", { name: "Quitter la salle" }).click();
  await expect(player).toHaveURL("/rooms");
  await expect(host.getByRole("heading", { name: "Participants (1)" })).toBeVisible();
  await expect(host.getByText("joueur-e2e")).toHaveCount(0);

  await hostContext.close();
  await playerContext.close();
});

test("configuration et décompte synchronisés dans deux navigateurs", async ({ browser }) => {
  const hostContext = await browser.newContext();
  const playerContext = await browser.newContext();
  try {
    const host = await hostContext.newPage();
    const player = await playerContext.newPage();
    await registerHost(host);
    const code = await createRoom(host);
    await continueAsGuest(player, "course-e2e");
    await player.getByLabel("Rejoindre avec un code").fill(code);
    await player.getByRole("button", { name: "Rejoindre", exact: true }).click();
    await expect(player).toHaveURL(`/rooms/${code}`);
    await expect(host.getByText("En direct", { exact: true })).toBeVisible();
    await expect(player.getByText("En direct", { exact: true })).toBeVisible();
    await host.getByRole("button", { name: "Ajouter Onyx (bot Expert)", exact: true }).click();
    await expect(player.getByText("bot", { exact: true })).toBeVisible();
    await expect(player.getByRole("listitem").filter({ hasText: "Onyx" })).toContainText("Expert");
    await openRoomRules(host);
    await host.getByLabel("Type de texte").selectOption("ALEATOIRE");
    await host.getByLabel("Nombre de mots").fill("40");
    await host.getByRole("button", { name: "Enregistrer la configuration" }).click();
    await openRoomRules(player);
    await expect(player.getByLabel("Nombre de mots")).toHaveValue("40");
    await expect(player.getByLabel("Type de texte")).toHaveValue("ALEATOIRE");
    await expect(player.getByLabel("Nombre de mots")).toBeDisabled();
    await host.getByRole("button", { name: "Lancer l'affaire" }).click();
    await Promise.all([
      expect(host.getByRole("status", { name: "Décompte" })).toBeVisible(),
      expect(player.getByRole("status", { name: "Décompte" })).toBeVisible(),
    ]);
    await expect(host.getByRole("region", { name: "Texte de la course" })).toBeVisible();
    await expect(player.getByRole("region", { name: "Texte de la course" }).locator(".race-text-source")).toHaveText(
      await host.getByRole("region", { name: "Texte de la course" }).locator(".race-text-source").innerText(),
    );
    await host.getByRole("button", { name: "Fermer la salle" }).click();
    await host.getByRole("dialog", { name: "Fermer la salle ?", exact: true }).getByRole("button", { name: "Fermer la salle", exact: true }).click();
    await expect(player.getByRole("main").getByRole("alert")).toHaveText("Cette salle a été fermée.");
  } finally {
    await hostContext.close();
    await playerContext.close();
  }
});

test("deux joueurs terminent la même course et l’hôte la retrouve dans son historique", async ({ page: host, browser }) => {
  test.setTimeout(60_000);
  const context = await browser.newContext();
  try {
    const player = await context.newPage();
    await registerHost(host);
    const code = await createRoom(host);
    await continueAsGuest(player, "course-historique");
    await player.getByLabel("Rejoindre avec un code").fill(code);
    await player.getByRole("button", { name: "Rejoindre", exact: true }).click();
    await expect(player).toHaveURL(`/rooms/${code}`);
    await openRoomRules(host);
    await host.getByLabel("Type de texte").selectOption("ALEATOIRE");
    await host.getByLabel("Complexité").selectOption("FACILE");
    await host.getByLabel("Nombre de mots").fill("10");
    for (const name of ["Ponctuation", "Chiffres", "Majuscules", "Accents", "Bonus activés"]) {
      await host.getByLabel(name, { exact: true }).uncheck();
    }
    await host.getByRole("button", { name: "Enregistrer la configuration" }).click();
    await openRoomRules(player);
    await expect(player.getByLabel("Nombre de mots")).toHaveValue("10");
    await host.getByRole("button", { name: "Lancer l'affaire" }).click();
    await Promise.all([host, player].map(async (page) => {
      const input = page.getByLabel("Zone de frappe", { exact: true });
      await expect(input).toBeEnabled();
      const text = await page.getByRole("region", { name: "Texte de la course" }).locator(".race-text-source").innerText();
      await input.focus();
      await page.keyboard.type(text, { delay: 55 });
      await page.getByRole("navigation", { name: "Étapes des résultats" }).getByRole("link", { name: "2 Rapport", exact: true }).click({ timeout: 30000 });
      await expect(page.getByRole("heading", { name: "Rapport d'enquête" })).toBeVisible();
    }));
    await expect(player.getByText("Tu restes dans la salle ; l'hôte lancera la prochaine course", { exact: true })).toBeVisible();
    await expect(player.getByRole("button", { name: "Nouvelle course", exact: true })).toHaveCount(0);
    const saved = host.getByRole("link", { name: "Ouvrir les résultats enregistrés" });
    await expect(saved).toBeVisible();
    const resultUrl = await saved.getAttribute("href");
    await host.goto("/dossier/archives");
    await host.locator(`a[href="${resultUrl}"]`).click();
    const standings = host.getByRole("table", { name: "Classement complet" });
    await expect(standings.getByRole("row")).toHaveCount(3);
    await expect(standings).toContainText("course-historique");
  } finally {
    await context.close();
  }
});

test("un invité ne peut pas créer de salle", async ({ page }) => {
  await continueAsGuest(page);
  await expect(page.getByRole("button", { name: "Créer une salle" })).toHaveCount(0);
  await expect(page.getByText("Tu joues en invité. Crée un compte pour ouvrir une salle.")).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Créer un compte", exact: true })).toHaveAttribute("href", "/register?next=%2Frooms");
  await expect(page.getByRole("main").getByRole("link", { name: "Se connecter", exact: true })).toHaveAttribute("href", "/login?next=%2Frooms");
});

test("code de salle inexistant : message d'erreur clair", async ({ page }) => {
  await continueAsGuest(page);
  await page.getByLabel("Rejoindre avec un code").fill("ZZZZZZ");
  await page.getByRole("button", { name: "Rejoindre" }).click();
  // Le message est dans notre alerte (Next.js a aussi une zone role="alert" pour les changements de page).
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Aucune salle ne correspond à ce code.");
});

test("explorateur en direct : une salle publique créée est rejointe par la partie rapide", async ({ browser }) => {
  const hostContext = await browser.newContext();
  const playerContext = await browser.newContext();
  try {
    const host = await hostContext.newPage();
    const player = await playerContext.newPage();
    await continueAsGuest(player, "explorateur-e2e");
    await player.goto("/rooms");
    await registerHost(host);
    const code = await createRoom(host);
    await expect(host.getByText("En direct", { exact: true })).toBeVisible();
    await openRoomRules(host);
    await host.getByLabel("Capacité", { exact: true }).fill("2");
    await host.getByRole("button", { name: "Enregistrer l’accès", exact: true }).click();
    const listed = player.getByRole("listitem").filter({ has: player.getByRole("heading", { name: code, exact: true }) });
    await expect(listed).toContainText("1 / 2");
    await player.getByRole("button", { name: "Faire une course", exact: true }).click();
    await expect(player).toHaveURL(`/rooms/${code}`);
    await expect(host.getByRole("heading", { name: "Participants (2)" })).toBeVisible();
    const kickDialog = host.getByRole("dialog", { name: /^Expulser .+ \?$/ });
    await host.getByRole("button", { name: "Expulser", exact: true }).click();
    await expect(kickDialog).toBeVisible();
    await kickDialog.getByRole("button", { name: "Annuler", exact: true }).click();
    await expect(kickDialog).not.toBeVisible();
    await expect(host.getByRole("heading", { name: "Participants (2)" })).toBeVisible();
    await host.getByRole("button", { name: "Expulser", exact: true }).click();
    await kickDialog.getByRole("button", { name: /^Expulser / }).click();
    await expect(host.getByRole("heading", { name: "Participants (1)" })).toBeVisible();
    await host.getByRole("button", { name: "Fermer la salle", exact: true }).click();
    await host.getByRole("dialog", { name: "Fermer la salle ?", exact: true }).getByRole("button", { name: "Fermer la salle", exact: true }).click();
  } finally {
    await hostContext.close();
    await playerContext.close();
  }
});

test("langue et thème : choix appliqués et mémorisés", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");

  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("button", { name: "Langue Français" }).click();
  await page.getByRole("group", { name: "Langue", exact: true }).getByRole("button", { name: "English" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  await page.getByRole("button", { name: "Theme System" }).click();
  await page.getByRole("group", { name: "Theme", exact: true }).getByRole("button", { name: "Dark", exact: true }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect.poll(async () => (await page.context().cookies()).find(({ name }) => name === "theme")?.value).toBe("dark");

  // Après rechargement : la langue et le thème sont conservés, sans flash (classe rendue par le serveur).
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
});
