import { expect, test, type Page } from "@playwright/test";
import { launchRace, prepareRace } from "./helpers/race";

async function expectNoHorizontalScroll(page: Page) {
  await expect.poll(() => page.evaluate(() =>
    document.documentElement.scrollWidth <= document.documentElement.clientWidth
      && document.body.scrollWidth <= document.documentElement.clientWidth,
  )).toBe(true);
}

test.beforeEach(async ({ page }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

test.describe("DES-06 — mobile tactile", () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test("accueil, connexion et salle sans débordement, piste accessible en course", async ({ page }) => {
    test.setTimeout(60000);
    await page.goto("/");
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    await expect(page.getByRole("link", { name: "Faire une course", exact: true }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Rejoindre", exact: true })).toBeVisible();
    await expectNoHorizontalScroll(page);
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Connexion", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Connexion", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Se connecter", exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "Invité", exact: true }).click();
    await expect(page.getByRole("button", { name: "Continuer en invité", exact: true })).toBeVisible();
    await expectNoHorizontalScroll(page);
    await page.goto("/register");
    await expect(page.getByRole("heading", { name: "Créer un compte", exact: true })).toBeVisible();
    await expectNoHorizontalScroll(page);
    await page.goto("/rooms");
    await expect(page.getByRole("heading", { name: "Salles publiques", exact: true })).toBeVisible();
    await expectNoHorizontalScroll(page);
    await page.goto("/page-inconnue-e2e");
    await expect(page.getByRole("heading", { name: "Cette page a disparu", exact: true })).toBeVisible();
    await expectNoHorizontalScroll(page);
    await prepareRace(page, { wordCount: 40, botLevels: ["NOOB"] });
    await expect(page.getByRole("heading", { name: "Participants (2)", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Lancer l'affaire", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Quitter la salle", exact: true })).toBeVisible();
    await expectNoHorizontalScroll(page);
    await launchRace(page);
    await expect(page.getByText("Clavier physique recommandé", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Zone de frappe", { exact: true })).toBeHidden();
    await expect(page.getByRole("region", { name: "Texte de la course" })).toBeHidden();
    const track = page.getByRole("region", { name: "Piste de course" });
    await expect(track).toBeVisible();
    await expect(track.getByRole("listitem")).toHaveCount(2);
    await expectNoHorizontalScroll(page);
    await page.goto("/dossier");
    await expect(page.getByRole("heading", { name: "Mon dossier", exact: true })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("partie rapide visible, code accessible et lancement sans défiler", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Nom d'utilisateur", { exact: true }).fill(`mobile-${crypto.randomUUID().slice(0, 18)}`);
    await page.getByLabel("Mot de passe", { exact: true }).fill("Password-e2e-123");
    await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("button", { name: "Faire une course", exact: true }).first()).toBeInViewport({ ratio: 1 });
    const join = page.getByRole("button", { name: "Rejoindre", exact: true });
    await join.scrollIntoViewIfNeeded();
    await expect(join).toBeInViewport({ ratio: 1 });
    const menu = page.getByRole("button", { name: "Menu", exact: true });
    await menu.focus();
    await page.keyboard.press("Enter");
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    const profile = page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Mon dossier" });
    await profile.focus();
    await page.keyboard.press("Escape");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeFocused();

    await page.goto("/rooms");
    await page.getByRole("button", { name: "Créer une salle", exact: true }).click();
    await expect(page.getByText("En direct", { exact: true })).toBeVisible();
    const launch = page.getByRole("button", { name: "Lancer l'affaire", exact: true });
    await expect(launch).toBeInViewport({ ratio: 1 });
    await expect(page.locator("summary").filter({ hasText: "Inviter des joueurs" })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("heading", { name: "Participants (1)" })).toBeInViewport({ ratio: 1 });
    await expect(page.getByLabel("Nombre de mots", { exact: true })).toBeHidden();
    await expect(launch).toBeDisabled();
    const reasonId = await launch.getAttribute("aria-describedby");
    expect(reasonId).toBeTruthy();
    await expect(page.locator(`[id="${reasonId}"]`)).toBeInViewport({ ratio: 1 });
  });

  test("historique et résultats enregistrés restent utilisables à 360 px", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Nom d'utilisateur", { exact: true }).fill("demo");
    await page.getByLabel("Mot de passe", { exact: true }).fill("TypingRace-demo-2026!");
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    await expect(page).toHaveURL("/");
    await page.goto("/dossier/archives");
    await expect(page.getByRole("heading", { name: "Registre des affaires", exact: true })).toBeVisible();
    await expectNoHorizontalScroll(page);
    await page.getByRole("table").getByRole("link").first().click();
    await expect(page.getByRole("region", { name: "Classement complet" })).toBeVisible();
    await expectNoHorizontalScroll(page);
    await page.goto("/invite/invitation-invalide");
    await expect(page.getByRole("heading", { name: "Convocation — invitation à une salle", exact: true })).toBeVisible();
    await expect(page.getByText(/Ce lien d’invitation est invalide/)).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});

test.describe("DES-06 — fenêtre étroite avec pointeur précis", () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: false, isMobile: false });

  test("la zone de frappe reste utilisable à 360 px", async ({ page }) => {
    test.setTimeout(60000);
    await prepareRace(page, { wordCount: 40, botLevels: ["NOOB"] });
    await launchRace(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(false);
    await expect(page.getByText("Clavier physique recommandé", { exact: true })).toBeHidden();
    const input = page.getByLabel("Zone de frappe", { exact: true });
    await expect(input).toBeVisible();
    await expect(input).toBeEnabled();
    const text = await page.getByRole("region", { name: "Texte de la course" }).locator(".race-text-source").innerText();
    await input.focus();
    await page.keyboard.type(text.slice(0, 10), { delay: 50 });
    const self = page.getByRole("region", { name: "Piste de course" }).getByRole("listitem")
      .filter({ has: page.getByText("toi", { exact: true }) });
    await expect(self.getByText(/^[1-9]\d*\s*%$/)).toBeVisible();
    await expect(self.getByText("En course", { exact: true })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});
