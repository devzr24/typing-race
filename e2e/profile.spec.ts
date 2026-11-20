import { expect, test } from "@playwright/test";
import { openRoomRules } from "./helpers/race";
import sharp from "sharp";

// Même isolation des IP que race.spec.ts : cinq inscriptions par IP et par heure.
test.beforeEach(async ({ page }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

test("profil modifié sans reconnexion puis historique d’une course", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/register");
  await page.getByLabel("Nom d'utilisateur", { exact: true }).fill(`profil-${crypto.randomUUID().slice(0, 18)}`);
  await page.getByLabel("Mot de passe", { exact: true }).fill("Password-e2e-123");
  await page.getByLabel("Confirmer le mot de passe").fill("Password-e2e-123");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByText("Termine une première course pour ouvrir ton dossier de records.", { exact: true })).toBeVisible();

  const header = page.getByRole("banner");
  await header.getByRole("link", { name: "Mon dossier", exact: true }).click();
  await expect(header.getByRole("link", { name: "Mon dossier", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Modifier ma carte", exact: true })).toBeVisible();
  await expect(page.getByText("Recrue", { exact: true })).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Progression vers Enquêteur", exact: true })).toHaveAttribute("aria-valuenow", "0");
  const tabs = page.getByRole("navigation", { name: "Mon dossier", exact: true });
  await tabs.getByRole("link", { name: "Archives", exact: true }).click();
  await expect(tabs.getByRole("link", { name: "Archives", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Registre des affaires", exact: true })).toBeVisible();
  await expect(page.getByText("Aucune affaire classée pour l’instant", { exact: true })).toBeVisible();
  await tabs.getByRole("link", { name: "Profil", exact: true }).click();
  await expect(tabs.getByRole("link", { name: "Profil", exact: true })).toHaveAttribute("aria-current", "page");
  const name = `joueur-${crypto.randomUUID().slice(0, 8)}`;
  await page.getByLabel("Pseudonyme d’affichage", { exact: true }).fill(name);
  await page.getByRole("button", { name: "Enregistrer le pseudonyme" }).click();
  await expect(header.getByText(name, { exact: true })).toBeVisible();

  const image = await sharp({ create: { width: 8, height: 6, channels: 3, background: "red" } }).png().toBuffer();
  await page.getByLabel("Photo de profil", { exact: true }).setInputFiles({
    name: "photo.png", mimeType: "image/png", buffer: image,
  });
  await page.getByRole("button", { name: "Téléverser la photo" }).click();
  // L'en-tête contient aussi le logo de Kei : on cible l'avatar par son adresse.
  const avatar = header.locator('img[src*="/api/avatars/"]');
  await expect(avatar).toHaveAttribute("src", /(?:\/|%2F)api(?:\/|%2F)avatars(?:\/|%2F)/);
  await expect.poll(() => avatar.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await page.reload();
  await expect(header.getByText(name, { exact: true })).toBeVisible();

  // Configuration de course courte identique au helper startShortRace de race.spec.ts.
  await page.goto("/");
  await page.getByRole("button", { name: "Créer une salle" }).click();
  await expect(page.getByText("En direct", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /bot Impossible/ }).click();
  await expect(page.getByText("bot", { exact: true })).toBeVisible();
  await openRoomRules(page);
  await page.getByLabel("Type de texte").selectOption("ALEATOIRE");
  await page.getByLabel("Complexité").selectOption("FACILE");
  await page.getByLabel("Nombre de mots").fill("10");
  for (const label of ["Ponctuation", "Chiffres", "Majuscules", "Accents", "Bonus activés"]) {
    await page.getByLabel(label, { exact: true }).uncheck();
  }
  await page.getByRole("button", { name: "Enregistrer la configuration" }).click();
  await expect(page.getByRole("button", { name: "Lancer l'affaire" })).toBeEnabled();
  await page.getByRole("button", { name: "Lancer l'affaire" }).click();
  await expect(page.getByLabel("Zone de frappe", { exact: true })).toBeEnabled({ timeout: 10000 });
  const text = await page.getByRole("region", { name: "Texte de la course" }).innerText();
  await page.getByLabel("Zone de frappe", { exact: true }).focus();
  await page.keyboard.type(text, { delay: 40 });
  await page.getByRole("navigation", { name: "Étapes des résultats" }).getByRole("link", { name: "2 Rapport", exact: true }).click({ timeout: 30000 });
  const persisted = page.getByRole("link", { name: "Ouvrir les résultats enregistrés" });
  await expect(persisted).toBeVisible({ timeout: 30000 });
  const resultUrl = await persisted.getAttribute("href");
  await header.getByRole("link", { name: "Mon dossier", exact: true }).click();
  await tabs.getByRole("link", { name: "Archives", exact: true }).click();
  const rows = page.getByRole("table", { name: "Historique", exact: true }).locator("tbody tr");
  await expect(rows).toHaveCount(1);
  await expect(rows.getByText("Affaire n° 0001", { exact: true })).toBeVisible();
  await expect(rows.getByRole("link")).toHaveAttribute("href", resultUrl!);
  await rows.getByRole("link").click();
  await expect(page).toHaveURL(resultUrl!);
  await expect(page.getByRole("table", { name: "Classement complet" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Classement complet" }).getByText(name, { exact: true })).toBeVisible();
  await page.goto("/dossier");
  const bestWpm = await page.getByText("Meilleur MPM", { exact: true }).locator("..").locator("dd").innerText();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(`Bon retour, ${name}.`);
  await expect(page.getByText("Dernier record", { exact: true })).toBeVisible();
  await expect(page.getByText(`${bestWpm} MPM`, { exact: true })).toBeVisible();
});
