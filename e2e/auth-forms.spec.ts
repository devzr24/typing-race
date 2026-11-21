import { expect, test } from "@playwright/test";

for (const route of ["/register", "/login"]) {
  test(`affiche et masque le mot de passe au clavier sur ${route}`, async ({ page }) => {
    await page.goto(route);
    const password = page.getByLabel("Mot de passe", { exact: true });
    const toggle = page.getByRole("button", { name: "Afficher le mot de passe", exact: true });
    await expect(password).toHaveCount(1);
    await password.fill("lampe-orbite-47-tulipe");
    await password.focus();
    await page.keyboard.press("Tab");
    await expect(toggle).toBeFocused();
    await expect(password).toHaveAttribute("type", "password");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await page.keyboard.press("Space");
    await expect(password).toHaveAttribute("type", "text");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(password).toHaveValue("lampe-orbite-47-tulipe");
    await page.keyboard.press("Space");
    await expect(password).toHaveAttribute("type", "password");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(password).toHaveValue("lampe-orbite-47-tulipe");
  });
}
