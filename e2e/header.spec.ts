import { expect, test } from "@playwright/test";

for (const locale of ["fr-FR", "en-US"]) {
  test.describe(`en-tête — ${locale}`, () => {
    test.use({ locale });

    for (const width of [360, 767, 768, 1280]) {
      test(`logo, évitement et navigation au clavier à ${width} px`, async ({ page }) => {
        const french = locale === "fr-FR";
        await page.setViewportSize({ width, height: 740 });
        await page.goto("/");
        const header = page.getByRole("banner");
        const logo = header.getByRole("link", { name: "Keyclue", exact: true });
        await expect(logo).toHaveCount(1);
        await expect(logo).toHaveAttribute("href", "/");
        await expect(logo.locator("img")).toBeVisible();
        await expect(logo.locator("img")).toHaveAttribute("alt", "");
        await expect(logo.locator("img")).toHaveAttribute("src", /kei-icone/);

        await page.keyboard.press("Tab");
        await expect(page.getByRole("link", { name: french ? "Aller au contenu" : "Skip to content" })).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(page.getByRole("main")).toBeFocused();

        const menu = header.getByRole("button", { name: "Menu", exact: true });
        const navigation = header.getByRole("navigation", { name: french ? "Navigation principale" : "Main navigation" });
        if (width < 768) {
          await expect(navigation).toBeHidden();
          await expect(menu).toBeVisible();
          await expect(menu).toHaveAccessibleName("Menu");
          if (width === 360) {
            const login = header.getByRole("link", { name: french ? "Connexion" : "Log in", exact: true });
            const boxes = await Promise.all([logo.boundingBox(), menu.boundingBox(), login.boundingBox()]);
            expect(boxes.every(Boolean)).toBe(true);
            const centers = boxes.map((box) => box!.y + box!.height / 2);
            expect(Math.max(...centers) - Math.min(...centers)).toBeLessThanOrEqual(1);
            await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
          }
          await menu.focus();
          await page.keyboard.press("Enter");
          await expect(menu).toHaveAttribute("aria-expanded", "true");
          // Échap est écouté par la navigation : le focus doit y être.
          await navigation.getByRole("link").first().focus();
          await page.keyboard.press("Escape");
          await expect(menu).toHaveAttribute("aria-expanded", "false");
          await expect(menu).toBeFocused();
          await page.keyboard.press("Enter");
        } else {
          await expect(menu).toBeHidden();
          await expect(navigation).toBeVisible();
        }
        await expect(navigation.getByRole("combobox", { name: french ? "Langue" : "Language" })).toBeVisible();
        const play = navigation.getByRole("link", { name: french ? "Jouer" : "Play", exact: true });
        await play.focus();
        await page.keyboard.press("Enter");
        await expect(page).toHaveURL("/rooms");
        if (width < 768) {
          await expect(menu).toHaveAttribute("aria-expanded", "false");
          await menu.click();
        }
        await expect(play).toHaveAttribute("aria-current", "page");
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      });
    }
  });
}
