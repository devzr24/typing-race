import { expect, type Page } from "@playwright/test";

export async function openRoomRules(page: Page) {
  const rules = page.locator("summary").filter({ hasText: /^(Modifier les règles|Voir toutes les règles)$/ });
  const details = rules.locator("..");
  if (await details.getAttribute("open") === null) await rules.click();
}

const botLevelLabels: Record<string, string> = {
  NOOB: "Novice", BEGINNER: "Débutant", INTERMEDIATE: "Intermédiaire", EXPERT: "Expert", IMPOSSIBLE: "Impossible",
};

export async function prepareRace(page: Page, { wordCount = 10, capacity, botLevels = ["IMPOSSIBLE"], bonusesEnabled = false }: {
  wordCount?: number; capacity?: number; botLevels?: string[]; bonusesEnabled?: boolean;
} = {}) {
  await page.goto("/register");
  await page.getByLabel("Nom d'utilisateur", { exact: true }).fill(`course-${crypto.randomUUID().slice(0, 18)}`);
  await page.getByLabel("Mot de passe", { exact: true }).fill("Password-e2e-123");
  await page.getByLabel("Confirmer le mot de passe").fill("Password-e2e-123");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL("/");
  await page.getByRole("button", { name: "Créer une salle" }).click();
  await expect(page.getByText("En direct", { exact: true })).toBeVisible();
  if (capacity !== undefined) {
    await openRoomRules(page);
    await page.getByLabel("Capacité", { exact: true }).fill(String(capacity));
    await page.getByRole("button", { name: "Enregistrer l’accès" }).click();
    await expect(page.getByRole("button", { name: /bot Novice/ })).toBeEnabled();
    await expect(page.getByLabel("Capacité", { exact: true })).toHaveValue(String(capacity));
  }
  for (const [index, level] of botLevels.entries()) {
    await page.getByRole("button", { name: new RegExp(`bot ${botLevelLabels[level]}`) }).click();
    await expect(page.getByText("bot", { exact: true })).toHaveCount(index + 1);
  }
  await openRoomRules(page);
  await page.getByLabel("Type de texte").selectOption("ALEATOIRE");
  await page.getByLabel("Complexité").selectOption("FACILE");
  await page.getByLabel("Nombre de mots").fill(String(wordCount));
  for (const name of ["Ponctuation", "Chiffres", "Majuscules", "Accents"]) {
    await page.getByLabel(name, { exact: true }).uncheck();
  }
  await page.getByLabel("Bonus activés", { exact: true }).setChecked(bonusesEnabled);
  await page.getByRole("button", { name: "Enregistrer la configuration" }).click();
  await expect(page.getByLabel("Nombre de mots")).toHaveValue(String(wordCount));
  // Sans bot, le lancement attend un second participant.
  if (botLevels.length) await expect(page.getByRole("button", { name: "Lancer l'affaire" })).toBeEnabled();
}

export async function launchRace(page: Page) {
  await page.getByRole("button", { name: "Lancer l'affaire" }).click();
  await expect(page.getByRole("status", { name: "Décompte" })).toBeVisible();
  await expect(page.getByLabel("Zone de frappe", { exact: true })).toBeEnabled({ timeout: 10000 });
}

export async function startShortRace(page: Page, beforeStart?: () => Promise<void>) {
  await prepareRace(page);
  await beforeStart?.();
  await launchRace(page);
}
