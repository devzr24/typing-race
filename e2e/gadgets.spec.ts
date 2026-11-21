import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
  await page.goto("/login");
  await page.getByRole("tab", { name: "Invité", exact: true }).click();
  await page.getByLabel("Pseudo temporaire").fill("recrue-e2e");
  await page.getByRole("button", { name: "Continuer en invité", exact: true }).click();
  await expect(page).toHaveURL("/");
});

for (const width of [360, 768, 1280]) {
  test(`panneau Réglages au clavier et effets persistants à ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const menu = page.getByRole("banner").getByRole("button", { name: width === 360 ? "Menu" : "recrue-e2e", exact: true });
    const panel = page.getByRole("group", { name: "Réglages" });
    await expect(panel).toBeHidden();
    await menu.focus();
    await page.keyboard.press("Enter");
    await expect(panel).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const theme = panel.getByRole("button", { name: "Thème Système" });
    await theme.focus();
    await page.keyboard.press("Enter");
    const options = panel.getByRole("group", { name: "Thème", exact: true });
    const system = options.getByRole("button", { name: "Système", exact: true, pressed: true });
    await expect(system).toBeFocused();
    await expect(system.locator("svg")).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await expect(options.getByRole("button", { name: "Clair", exact: true })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(options).toBeHidden();
    await expect(theme).toBeFocused();
    const sound = panel.getByRole("button", { name: /^Son/ });
    await expect(sound).toHaveText("Son : coupé");
    await expect(sound).toHaveAttribute("aria-pressed", "false");
    await sound.click();
    await expect(sound).toHaveText("Son : activé");
    await expect(sound).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(menu).toBeFocused();

    await menu.click();
    const effects = panel.getByRole("button", { name: /^Animations/ });
    await expect(effects).toHaveAttribute("aria-pressed", "true");
    await expect(effects).toHaveText("Animations : activées");
    await effects.click();
    await expect(effects).toHaveAttribute("aria-pressed", "false");
    await expect(effects).toHaveText("Animations : désactivées");
    await expect(page.locator("html")).toHaveClass(/\bfx-off\b/);
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    await page.reload();
    await expect(page.locator("html")).toHaveClass(/\bfx-off\b/);
    await menu.click();
    await expect(effects).toHaveAttribute("aria-pressed", "false");
    await effects.click();
    await expect(page.locator("html")).not.toHaveClass(/\bfx-off\b/);
    await page.reload();
    await expect(page.locator("html")).not.toHaveClass(/\bfx-off\b/);
  });
}

test("les mouvements réduits désactivent les effets", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 360, height: 740 });
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCSS("animation-name", "header-drawer-fade");
  const effects = page.getByRole("button", { name: /^Animations/ });
  await expect(effects).toBeDisabled();
  await expect(effects).toHaveAttribute("aria-pressed", "false");
  await expect(effects).toHaveText("Animations : désactivées");
});
