import "dotenv/config";
import { expect, test, type Page } from "@playwright/test";
import { Client } from "pg";

async function continueAsGuest(page: Page) {
  await page.goto("/login?next=%2Frooms");
  await page.getByRole("tab", { name: "Invité", exact: true }).click();
  await page.getByLabel("Pseudo temporaire").fill("jouer-e2e");
  await page.getByRole("button", { name: "Continuer en invité", exact: true }).click();
  await expect(page).toHaveURL("/rooms");
}

async function createRoom(page: Page) {
  // Adresse distincte : l'inscription est limitée par adresse IP.
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
  await page.goto("/register");
  await page.getByLabel("Nom d'utilisateur", { exact: true }).fill(`jouer-${crypto.randomUUID().slice(0, 18)}`);
  await page.getByLabel("Mot de passe", { exact: true }).fill("Password-e2e-123");
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/rooms");
  await page.getByRole("button", { name: "Créer une salle", exact: true }).click();
  await expect(page).toHaveURL(/\/rooms\/[A-HJ-NP-Z2-9]{6}$/);
  await expect(page.getByText("En direct", { exact: true })).toBeVisible();
  return page.url().split("/rooms/")[1];
}

test.describe("Jouer", () => {
  // La configuration du projet impose aussi un seul worker pour la base partagée.
  test.describe.configure({ mode: "serial" });

  for (const method of ["code", "fiche"] as const) {
    test(`rejoindre par ${method} depuis /rooms`, async ({ page: host, browser }) => {
      const playerContext = await browser.newContext();
      let created = false;
      try {
        const player = await playerContext.newPage();
        await continueAsGuest(player);
        // Le joueur reste sur /rooms pendant la création : la fiche doit arriver en direct.
        const code = await createRoom(host);
        created = true;
        if (method === "code") {
          await player.getByLabel("Rejoindre avec un code", { exact: true }).fill(code.toLowerCase());
          await player.locator("form").filter({ has: player.getByLabel("Rejoindre avec un code", { exact: true }) })
            .getByRole("button", { name: "Rejoindre", exact: true }).click();
        } else {
          const card = player.getByRole("listitem").filter({ has: player.getByRole("heading", { name: code, exact: true }) });
          await expect(card).toContainText("1 / 8");
          await player.setViewportSize({ width: 360, height: 740 });
          await player.goto("/rooms?notice=roomKicked");
          const languages = player.getByRole("group", { name: "Langue du texte", exact: true });
          const complexities = player.getByRole("group", { name: "Complexité", exact: true });
          await expect(languages.locator("legend")).toBeVisible();
          await expect(complexities.locator("legend")).toBeVisible();
          const historyLength = await player.evaluate(() => history.length);
          await languages.getByRole("button", { name: "Anglais", exact: true }).click();
          await expect(player).toHaveURL("/rooms?notice=roomKicked&langue=EN");
          await expect(card).toHaveCount(0);
          await languages.getByRole("button", { name: "Français", exact: true }).click();
          await complexities.getByRole("button", { name: "Moyen", exact: true }).click();
          await expect(player).toHaveURL("/rooms?notice=roomKicked&langue=FR&niveau=MOYEN");
          expect(await player.evaluate(() => history.length)).toBe(historyLength);
          await player.goto("/rooms?notice=roomKicked&langue=FR&niveau=MOYEN");
          await expect(languages.getByRole("button", { name: "Français", exact: true })).toHaveAttribute("aria-pressed", "true");
          await expect(complexities.getByRole("button", { name: "Moyen", exact: true })).toHaveAttribute("aria-pressed", "true");
          await expect(card).toBeVisible();
          expect(await player.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
          await player.goto("/rooms?langue=invalide&niveau=invalide");
          await expect(languages.getByRole("button", { name: "Toutes", exact: true })).toHaveAttribute("aria-pressed", "true");
          await expect(complexities.getByRole("button", { name: "Toutes", exact: true })).toHaveAttribute("aria-pressed", "true");
          await languages.getByRole("button", { name: "Français", exact: true }).click();
          await languages.getByRole("button", { name: "Toutes", exact: true }).click();
          await expect(player).toHaveURL("/rooms?niveau=invalide");
          await expect(card).toContainText("30 mots");
          await expect(card).toContainText("Sans limite");
          await card.getByRole("button", { name: "Rejoindre", exact: true }).click();
        }
        await expect(player).toHaveURL(`/rooms/${code}`);
        await expect(host.getByRole("heading", { name: "Participants (2)", exact: true })).toBeVisible();
      } finally {
        if (created) {
          await host.getByRole("button", { name: "Fermer la salle", exact: true }).click();
          await host.getByRole("dialog", { name: "Fermer la salle ?", exact: true }).getByRole("button", { name: "Fermer la salle", exact: true }).click();
          await expect(host.getByRole("main").getByRole("alert")).toHaveText("Cette salle a été fermée.");
        }
        await playerContext.close();
      }
    });
  }

  test("bandeau après exclusion d'une salle", async ({ page }) => {
    await page.goto("/rooms?notice=roomKicked");
    await expect(page.getByText("Tu as été expulsé de la salle.", { exact: true })).toBeVisible();
  });

  test.describe("sans salle publique", () => {
    test.beforeEach(async () => {
      // Ne jamais nettoyer une base distante (le .env local peut viser la production) :
      // seulement une base locale et un serveur local.
      const url = process.env.DATABASE_URL ?? "";
      test.skip(!!process.env.E2E_BASE_URL || !/@(localhost|127\.0\.0\.1)[:/]/.test(url), "Ces cas nécessitent le nettoyage d'une base locale de test.");
      const client = new Client({ connectionString: url });
      await client.connect();
      try {
        await client.query(`DELETE FROM "Room" WHERE visibility = 'PUBLIQUE'`);
      } finally {
        await client.end();
      }
    });

    test("la partie rapide affiche noPublicRoom pour un invité", async ({ page }) => {
      await continueAsGuest(page);
      await page.getByRole("button", { name: "Faire une course", exact: true }).click();
      await expect(page.getByRole("main").getByRole("alert")).toHaveText("Aucune salle publique n’est disponible pour le moment.");
      await expect(page).toHaveURL("/rooms");
    });

    test("affiche Aucune affaire ouverte à 360 px", async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto("/rooms");
      await expect(page.getByRole("heading", { level: 1, name: "Jouer", exact: true })).toBeVisible();
      await expect(page.getByRole("heading", { level: 2, name: "Salles publiques", exact: true })).toBeVisible();
      await expect(page.getByRole("complementary", { name: "Aucune affaire ouverte", exact: true })).toBeVisible();
      await expect(page.getByRole("group", { name: "Langue du texte", exact: true })).toHaveCount(0);
      await expect(page.getByRole("group", { name: "Complexité", exact: true })).toHaveCount(0);
      await expect(page.getByText("Aucune salle ne correspond aux filtres.", { exact: true })).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  });
});
