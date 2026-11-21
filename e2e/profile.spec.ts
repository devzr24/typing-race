import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openRoomRules } from "./helpers/race";
import sharp from "sharp";

// Même isolation des IP que race.spec.ts : cinq inscriptions par IP et par heure.
test.beforeEach(async ({ page }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

test("édition accessible à 360 px et annulation du dépôt de photo", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/register");
  const originalName = `agent-${crypto.randomUUID().slice(0, 8)}`;
  await page.getByLabel("Nom d'utilisateur", { exact: true }).fill(originalName);
  await page.getByLabel("Mot de passe", { exact: true }).fill("Password-e2e-123");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/dossier");

  const card = page.getByRole("article", { name: "Carte de détective" });
  const edit = card.getByRole("button", { name: "Modifier ma carte" });
  await card.hover({ position: { x: 30, y: 40 } });
  await expect(card).toHaveCSS("transform", "none");
  await expect.poll(() => page.evaluate(() =>
    document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await edit.focus();
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog", { name: "Mettre à jour ma carte" });
  const nickname = dialog.getByLabel("Pseudonyme d’affichage");
  await expect(nickname).toBeFocused();
  expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  const audit = await new AxeBuilder({ page }).include("dialog[open]")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(audit.violations).toEqual([]);
  await nickname.fill("autre-agent");

  const image = await sharp({ create: { width: 8, height: 6, channels: 3, background: "red" } }).png().toBuffer();
  const dataTransfer = await page.evaluateHandle((base64) => {
    const transfer = new DataTransfer();
    const bytes = Uint8Array.from(atob(base64), (byte) => byte.charCodeAt(0));
    transfer.items.add(new File([bytes], "photo.png", { type: "image/png" }));
    return transfer;
  }, image.toString("base64"));
  await dialog.getByRole("button", { name: "Changer", exact: true }).dispatchEvent("drop", { dataTransfer });
  await dataTransfer.dispose();
  await expect(dialog.locator('img[src^="blob:"]')).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(edit).toBeFocused();
  await expect(card.getByText(originalName, { exact: true })).toBeVisible();
  await edit.click();
  await expect(nickname).toHaveValue(originalName);
  await expect(dialog.locator('img[src^="blob:"]')).toHaveCount(0);
});

test("profil modifié sans reconnexion puis historique d’une course", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/register");
  await page.getByLabel("Nom d'utilisateur", { exact: true }).fill(`profil-${crypto.randomUUID().slice(0, 18)}`);
  await page.getByLabel("Mot de passe", { exact: true }).fill("Password-e2e-123");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByText(/^Bienvenue, /)).toBeVisible();

  const header = page.getByRole("banner");
  const menu = header.getByRole("button", { name: "Menu", exact: true });
  const drawer = page.getByRole("dialog", { name: "Menu", exact: true });
  const profile = drawer.getByRole("link", { name: "Mon dossier", exact: true });
  await menu.click();
  await profile.click();
  await expect(page).toHaveURL("/dossier");
  await expect(drawer).toBeHidden();
  await menu.click();
  await expect(profile).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  const card = page.getByRole("article", { name: "Carte de détective" });
  const edit = card.getByRole("button", { name: "Modifier ma carte" });
  await expect(edit).toBeVisible();
  await expect(card.getByText("Recrue", { exact: true })).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Progression vers Enquêteur", exact: true })).toHaveAttribute("aria-valuenow", "0");
  const tabs = page.getByRole("navigation", { name: "Mon dossier", exact: true });
  await tabs.getByRole("link", { name: "Archives", exact: true }).click();
  await expect(tabs.getByRole("link", { name: "Archives", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Registre des affaires", exact: true })).toBeVisible();
  await expect(page.getByText("Aucune affaire classée pour l’instant", { exact: true })).toBeVisible();
  await tabs.getByRole("link", { name: "Profil", exact: true }).click();
  await expect(tabs.getByRole("link", { name: "Profil", exact: true })).toHaveAttribute("aria-current", "page");
  const name = `joueur-${crypto.randomUUID().slice(0, 8)}`;
  const accountButton = header.getByRole("button", { name, exact: true });
  await edit.click();
  const dialog = page.getByRole("dialog", { name: "Mettre à jour ma carte" });
  const nickname = dialog.getByLabel("Pseudonyme d’affichage", { exact: true });
  await expect(nickname).toBeFocused();
  await nickname.fill("ab");
  const save = dialog.getByRole("button", { name: "Enregistrer", exact: true });
  await save.click();
  await expect(nickname).toHaveAttribute("aria-invalid", "true");
  await expect(nickname).toBeFocused();
  await nickname.fill(name);

  const image = await sharp({ create: { width: 8, height: 6, channels: 3, background: "red" } }).png().toBuffer();
  await dialog.getByLabel("Photo de profil", { exact: true }).setInputFiles({
    name: "photo.png", mimeType: "image/png", buffer: image,
  });
  const preview = dialog.locator('img[src^="blob:"]');
  await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await save.click();
  await expect(dialog).not.toBeVisible();
  await expect(edit).toBeFocused();
  await expect(card.getByText(name, { exact: true })).toBeVisible();
  await expect(accountButton).toBeVisible();
  await expect(card.locator('img[src^="/api/avatars/"]')).toBeVisible();
  const avatar = accountButton.locator("img");
  await expect(avatar).toHaveAttribute("src", /(?:\/|%2F)api(?:\/|%2F)avatars(?:\/|%2F)/);
  await expect.poll(() => avatar.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await page.reload();
  await expect(accountButton).toBeVisible();

  // Configuration de course courte identique au helper startShortRace de race.spec.ts.
  await page.goto("/rooms");
  await page.getByRole("button", { name: "Créer une salle" }).click();
  await expect(page.getByText("En direct", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Ajouter .*bot Impossible/ }).click();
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
  const text = await page.getByRole("region", { name: "Texte de la course" }).locator(".race-text-source").innerText();
  await page.getByLabel("Zone de frappe", { exact: true }).focus();
  await page.keyboard.type(text, { delay: 40 });
  await page.getByRole("navigation", { name: "Étapes des résultats" }).getByRole("link", { name: "2 Rapport", exact: true }).click({ timeout: 30000 });
  const persisted = page.getByRole("link", { name: "Ouvrir les résultats enregistrés" });
  await expect(persisted).toBeVisible({ timeout: 30000 });
  const resultUrl = await persisted.getAttribute("href");
  await menu.click();
  await profile.click();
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
  await expect(page.getByText(`Bon retour, ${name}.`, { exact: true })).toBeVisible();
  // La carte de détective de l'accueil montre le vrai record (ADR 0027).
  await expect(page.getByRole("region", { name: "La carte de détective" }).getByText(`${bestWpm} MPM`, { exact: true })).toBeVisible();
});
