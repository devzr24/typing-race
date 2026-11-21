import { expect, test } from "@playwright/test";

for (const width of [360, 768, 1280]) {
  test(`panneau Réglages au clavier et effets persistants à ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const menu = page.getByRole("button", { name: "Menu", exact: true });
    if (await menu.isVisible()) await menu.click();
    const gadgets = page.getByRole("button", { name: "Réglages", exact: true });
    await expect(gadgets).toHaveAttribute("aria-expanded", "false");
    await gadgets.focus();
    await page.keyboard.press("Enter");
    await expect(gadgets).toHaveAttribute("aria-expanded", "true");
    const panel = page.locator(`[id="${await gadgets.getAttribute("aria-controls")}"]`);
    await expect(panel).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(panel.getByLabel("Thème")).toBeVisible();
    const sound = panel.getByRole("button", { name: /^Son/ });
    await expect(sound).toHaveText("Son : coupé");
    await expect(sound).toHaveAttribute("aria-pressed", "false");
    await sound.click();
    await expect(sound).toHaveText("Son : activé");
    await expect(sound).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(gadgets).toBeFocused();
    if (width === 360) await expect(menu).toHaveAttribute("aria-expanded", "true");

    await gadgets.click();
    const effects = panel.getByRole("button", { name: /^Animations/ });
    await expect(effects).toHaveAttribute("aria-pressed", "true");
    await expect(effects).toHaveText("Animations : activées");
    await effects.click();
    await expect(effects).toHaveAttribute("aria-pressed", "false");
    await expect(effects).toHaveText("Animations : désactivées");
    await expect(page.locator("html")).toHaveClass(/\bfx-off\b/);
    await page.getByRole("heading", { level: 1 }).click();
    await expect(panel).toBeHidden();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    await page.reload();
    await expect(page.locator("html")).toHaveClass(/\bfx-off\b/);
    if (await menu.isVisible()) await menu.click();
    await gadgets.click();
    await expect(effects).toHaveAttribute("aria-pressed", "false");
    await effects.click();
    await expect(page.locator("html")).not.toHaveClass(/\bfx-off\b/);
    await page.reload();
    await expect(page.locator("html")).not.toHaveClass(/\bfx-off\b/);
  });
}

test("les mouvements réduits désactivent les effets", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Réglages", exact: true }).click();
  const effects = page.getByRole("button", { name: /^Animations/ });
  await expect(effects).toBeDisabled();
  await expect(effects).toHaveAttribute("aria-pressed", "false");
  await expect(effects).toHaveText("Animations : désactivées");
});
