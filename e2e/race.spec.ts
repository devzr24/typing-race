import { expect, test, type Page } from "@playwright/test";
import { launchRace, prepareRace, startShortRace } from "./helpers/race";

// Chaque test simule un client distinct : la limite de 5 inscriptions par IP et par heure (SEC-03)
// s'appliquerait sinon à toute la suite, qui tourne depuis la même machine.
test.beforeEach(async ({ page }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});


// Les résultats s'ouvrent sur la Révélation (ADR 0025) : le rapport est à l'étape 2.
async function openReport(page: Page) {
  await page.getByRole("navigation", { name: "Étapes des résultats" }).getByRole("link", { name: "2 Rapport", exact: true }).click({ timeout: 10000 });
  await expect(page.getByRole("heading", { name: "Rapport d'enquête" })).toBeVisible();
}

test("course complète avec un bot et arrivée du joueur", async ({ page }) => {
  test.setTimeout(60000);
  await startShortRace(page);
  const track = page.getByRole("region", { name: "Piste de course" });
  await expect(track.getByRole("listitem")).toHaveCount(2);
  await expect(track.getByText("bot", { exact: true })).toBeVisible();
  await expect.poll(() => track.locator("canvas").evaluate((canvas: HTMLCanvasElement) => {
    const pixels = canvas.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height).data;
    return pixels?.some((value, index) => index % 4 === 3 && value > 0) ?? false;
  })).toBe(true);
  const text = await page.getByRole("region", { name: "Texte de la course" }).locator(".race-text-source").innerText();
  expect(text.split(/\s+/)).toHaveLength(10);
  await page.getByLabel("Zone de frappe", { exact: true }).focus();
  await page.keyboard.type(text, { delay: 40 });
  await page.getByRole("navigation", { name: "Étapes des résultats" }).getByRole("link", { name: "2 Rapport", exact: true }).click({ timeout: 30000 });
  await expect(page.getByRole("heading", { name: "Rapport d'enquête" })).toBeVisible({ timeout: 30000 });
  const podium = page.getByRole("region", { name: "Podium", exact: true });
  const standings = page.getByRole("table", { name: "Classement complet" });
  await expect(podium).toBeVisible();
  await expect(podium.getByRole("listitem")).toHaveCount(2);
  await expect(standings).toBeVisible();
  await expect(standings.getByRole("row")).toHaveCount(3);
  // Dans la salle, le bot porte le nom de son personnage ; l'archive ne connaît pas son niveau
  // (aucune migration) et garde le nom du bot : on compare les chiffres de chaque ligne.
  await expect(standings.getByRole("rowheader", { name: "le Fantôme (bot)" })).toBeVisible();
  const cells = await standings.locator("tbody td").allTextContents();
  const podiumMpm = await podium.getByRole("listitem").allTextContents().then((items) => items.map((item) => item.match(/[\d,]+ MPM/)?.[0]));
  await page.getByRole("link", { name: "Ouvrir les résultats enregistrés" }).click();
  await expect(page).toHaveURL(/\/races\/[^/]+$/);
  await expect(page.getByRole("table", { name: "Classement complet" }).locator("tbody td")).toHaveText(cells);
  const archivedPodium = page.getByRole("region", { name: "Podium", exact: true }).getByRole("listitem");
  await expect(archivedPodium).toHaveCount(podiumMpm.length);
  expect(await archivedPodium.allTextContents().then((items) => items.map((item) => item.match(/[\d,]+ MPM/)?.[0]))).toEqual(podiumMpm);
});

test("résultats en pages : clavier, historique, actions et participants avec un bot à 360 px", async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 360, height: 740 });
  await startShortRace(page);
  const roomUrl = page.url();
  const text = await page.getByRole("region", { name: "Texte de la course" }).locator(".race-text-source").innerText();
  await page.getByLabel("Zone de frappe", { exact: true }).focus();
  await page.keyboard.type(text, { delay: 40 });
  const title = page.locator("h1#reveal-title");
  await expect(title).toHaveText("Révélation", { timeout: 30000 });
  await expect(title).not.toBeFocused();
  await expect(page).toHaveURL(roomUrl);
  await expect(page.locator(".reveal-board")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Rapport d'enquête" })).toHaveCount(0);
  const nav = page.getByRole("navigation", { name: "Étapes des résultats" });
  await expect(nav.getByRole("link")).toHaveCount(4);
  await nav.getByRole("link", { name: "1 Révélation", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(nav.getByRole("link", { name: "2 Rapport", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`${roomUrl}?etape=rapport`);
  await expect(title).toHaveText("Rapport");
  await expect(title).toBeFocused();
  await expect(nav.getByRole("link", { name: "2 Rapport", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".reveal-board")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Rapport d'enquête" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(roomUrl);
  await expect(title).toHaveText("Révélation");
  await expect(title).toBeFocused();
  const newRace = page.getByRole("button", { name: "Nouvelle course", exact: true });
  const leave = page.getByRole("button", { name: "Quitter la salle", exact: true });
  await expect(newRace).toBeInViewport({ ratio: 1 });
  await expect(leave).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: /^Étape précédente/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Étape suivante : Rapport", exact: true }).click();
  await expect(title).toHaveText("Rapport");
  await expect(title).toBeFocused();
  await page.getByRole("button", { name: "Étape suivante : Analyse", exact: true }).click();
  await expect(title).toHaveText("Analyse");
  await expect(title).toBeFocused();
  await expect(page.locator(".investigation-report")).toHaveCount(1);
  await expect(page.getByRole("img", { name: /Évolution du MPM/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Touches manquées/ })).toBeVisible();
  await page.getByRole("button", { name: "Étape suivante : Prochaine course", exact: true }).click();
  await expect(page).toHaveURL(`${roomUrl}?etape=suite`);
  await expect(title).toHaveText("Prochaine course");
  await expect(page.getByRole("heading", { name: "Participants (2)", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Étape suivante/ })).toHaveCount(0);
  await expect(newRace).toBeInViewport({ ratio: 1 });
  await expect(leave).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Étape précédente : Analyse", exact: true }).click();
  await expect(title).toHaveText("Analyse");
  await expect(title).toBeFocused();
  await newRace.click();
  await expect(page).toHaveURL(roomUrl);
  await expect(page.getByRole("button", { name: "Lancer l'affaire", exact: true })).toBeVisible();
});

test("COURSE-08 — reprendre après rechargement conserve la progression et permet l’arrivée", async ({ page }) => {
  test.setTimeout(60000);
  await prepareRace(page, { wordCount: 40, botLevels: ["NOOB"] });
  await page.getByLabel("Mode d'erreur").selectOption("LIBRE");
  await page.getByRole("button", { name: "Enregistrer la configuration" }).click();
  await launchRace(page);
  const self = page.getByRole("region", { name: "Piste de course" }).getByRole("listitem")
    .filter({ has: page.getByText("toi", { exact: true }) });
  const input = page.getByLabel("Zone de frappe", { exact: true });
  const raceText = page.getByRole("region", { name: "Texte de la course" });
  const text = await raceText.locator(".race-text-source").innerText();
  const wrongCharacter = text[0] === "x" ? "z" : "x";
  // La dernière frappe change le pourcentage arrondi, donc son affichage confirme tout le préfixe.
  const position = Math.ceil(text.length * 0.245);
  expect(Math.round((position - 1) / text.length * 100)).toBeLessThan(Math.round(position / text.length * 100));
  const percentage = new RegExp(`^${Math.round(position / text.length * 100)}\\s*%$`);
  await input.focus();
  await page.keyboard.type(wrongCharacter + text.slice(1, position), { delay: 50 });
  // La piste reflète la position confirmée par le serveur, avant le rechargement.
  await expect(self.getByText(percentage)).toBeVisible();
  await expect(self.getByText("En course", { exact: true })).toBeVisible();
  const disconnectedAt = Date.now();
  await page.reload();
  await expect(input).toBeVisible({ timeout: 10000 });
  await expect(input).toBeEnabled({ timeout: 10000 });
  await expect(raceText.locator(".race-letter").first()).toHaveClass(/underline/);
  await expect(self.getByText(percentage)).toBeVisible();
  await expect(self.getByText("En course", { exact: true })).toBeVisible();
  expect(Date.now() - disconnectedAt).toBeLessThan(30000);
  await input.focus();
  await page.keyboard.type(text.slice(position), { delay: 50 });
  await openReport(page);
});

test("le joueur arrivé voit les résultats sans attendre le bot Novice", async ({ page }) => {
  test.setTimeout(60000);
  await prepareRace(page, { botLevels: ["NOOB"] });
  await launchRace(page);
  const text = await page.getByRole("region", { name: "Texte de la course" }).locator(".race-text-source").innerText();
  await page.getByLabel("Zone de frappe", { exact: true }).focus();
  await page.keyboard.type(text, { delay: 40 });
  await openReport(page);
  await expect(page.getByRole("table", { name: "Classement complet" }).getByRole("row")).toHaveCount(3);
});

test("le premier arrivé attend le second humain avant le rapport d'enquête", async ({ page: host, browser }) => {
  test.setTimeout(60000);
  const context = await browser.newContext();
  try {
    await prepareRace(host, { botLevels: [], bonusesEnabled: false });
    const code = host.url().split("/rooms/")[1];
    const player = await context.newPage();
    await player.goto("/login");
    await player.getByRole("tab", { name: "Invité", exact: true }).click();
    await player.getByLabel("Pseudo temporaire").fill("second-e2e");
    await player.getByRole("button", { name: "Continuer en invité" }).click();
    await expect(player).toHaveURL("/");
    await player.getByLabel("Rejoindre avec un code").fill(code);
    await player.getByRole("button", { name: "Rejoindre", exact: true }).click();
    await expect(player).toHaveURL(`/rooms/${code}`);
    await expect(host.getByRole("heading", { name: "Participants (2)" })).toBeVisible();
    await expect(player.getByText("En direct", { exact: true })).toBeVisible();
    await launchRace(host);
    const playerInput = player.getByLabel("Zone de frappe", { exact: true });
    await expect(playerInput).toBeEnabled({ timeout: 10000 });
    const text = await host.getByRole("region", { name: "Texte de la course" }).locator(".race-text-source").innerText();
    await host.getByLabel("Zone de frappe", { exact: true }).focus();
    await host.keyboard.type(text, { delay: 40 });
    const result = host.getByRole("region", { name: "Ta course est close", exact: true });
    await expect(result.getByRole("heading", { name: "Ta course est close", exact: true })).toBeVisible();
    await expect(result.getByText("1er", { exact: true })).toBeVisible();
    await expect(result.getByRole("link", { name: "La course continue : 1 coureur en piste", exact: true })).toBeVisible();
    await expect(host.getByRole("heading", { name: "Rapport d'enquête" })).toHaveCount(0);
    await expect(player.getByRole("heading", { name: "Rapport d'enquête" })).toHaveCount(0);
    await expect(playerInput).toBeEnabled();
    await player.getByRole("button", { name: "Abandonner", exact: true }).click();
    await player.getByRole("dialog", { name: "Abandonner la course ?", exact: true }).getByRole("button", { name: "Abandonner", exact: true }).click();
    for (const page of [host, player]) {
      await openReport(page);
    }
  } finally {
    await context.close();
  }
});

test("BONUS-03 — annonce du bonus au joueur retardataire", async ({ page }) => {
  test.setTimeout(60000);
  await prepareRace(page, { wordCount: 100, bonusesEnabled: true });
  await launchRace(page);
  const track = page.getByRole("region", { name: "Piste de course" });
  const self = track.getByRole("listitem").filter({ has: page.getByText("toi", { exact: true }) });
  const bot = track.getByRole("listitem").filter({ has: page.getByText("bot", { exact: true }) });
  const text = await page.getByRole("region", { name: "Texte de la course" }).locator(".race-text-source").innerText();
  await page.getByLabel("Zone de frappe", { exact: true }).focus();
  await page.keyboard.type(text[0]);
  await expect(bot.getByText(/^[1-9]\d*\s*%$/)).toBeVisible();
  await expect(self.getByText("En course", { exact: true })).toBeVisible();
  // engine.ts consomme les seuils lorsque le meneur les franchit, même si le dernier reste sous 25 %.
  await expect(self.getByText(/^(?:a déclenché : )?(?:−3 mots|\+3 mots pour le meneur|Brouillard)$/))
    .toBeVisible({ timeout: 30000 });
  // Le joueur franchit ensuite lui-même 25 %, quelle que soit la modification de son texte.
  const currentText = await page.getByRole("region", { name: "Texte de la course" }).locator(".race-text-source").innerText();
  const position = Math.ceil(currentText.length * 0.26);
  await page.keyboard.type(currentText.slice(1, position), { delay: 100 });
  await expect(self.getByText(/^(?:2[6-9]|[3-9]\d|100)\s*%$/)).toBeVisible();
  await expect(self.getByText("En course", { exact: true })).toBeVisible();
});

test("coller et déposer ne font pas progresser le joueur", async ({ page }) => {
  test.setTimeout(60000);
  await startShortRace(page);
  const text = await page.getByRole("region", { name: "Texte de la course" }).locator(".race-text-source").innerText();
  const input = page.getByLabel("Zone de frappe", { exact: true });
  const prevented = await input.evaluate((element, text) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", text);
    const paste = new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true });
    const drop = new DragEvent("drop", { dataTransfer: clipboardData, bubbles: true, cancelable: true });
    const beforeInput = new InputEvent("beforeinput", { inputType: "insertFromPaste", data: text, bubbles: true, cancelable: true });
    return [paste, drop, beforeInput].map((event) => !element.dispatchEvent(event));
  }, text);
  expect(prevented).toEqual([true, true, true]);
  const self = page.getByRole("region", { name: "Piste de course" }).getByRole("listitem").filter({ has: page.getByText("toi", { exact: true }) });
  await expect(self).toContainText(/0\s*%/);
  // Une frappe suivante part toujours du premier caractère.
  await input.focus();
  await page.keyboard.type(text[0]);
  await expect(page.getByRole("region", { name: "Texte de la course" }).locator(".race-letter").first()).toHaveClass(/text-cyan/);
});

test("abandon avec confirmation puis résultats immédiats", async ({ page }) => {
  test.setTimeout(60000);
  await startShortRace(page);
  const abandon = page.getByRole("button", { name: "Abandonner", exact: true });
  await abandon.click();
  const dialog = page.getByRole("dialog", { name: "Abandonner la course ?", exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleDescription("Ta progression sera figée.");
  await expect(dialog.getByRole("button", { name: "Annuler", exact: true })).toBeFocused();
  await dialog.getByRole("button", { name: "Annuler", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByLabel("Zone de frappe", { exact: true })).toBeEnabled();
  await expect(page.getByLabel("Zone de frappe", { exact: true })).toBeFocused();
  await abandon.click();
  await dialog.getByRole("button", { name: "Abandonner", exact: true }).click();
  await openReport(page);
  await expect(page.getByRole("table", { name: "Classement complet" })).toContainText("Abandon");
  await expect(page.getByLabel("Zone de frappe", { exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("table", { name: "Classement complet" })).toContainText("Abandon");
  await expect(page.getByLabel("Zone de frappe", { exact: true })).toHaveCount(0);
});
