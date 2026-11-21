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
          const dialog = page.getByRole("dialog", { name: "Menu", exact: true });
          const login = dialog.getByRole("link", { name: french ? "Connexion" : "Log in", exact: true });
          await menu.focus();
          await page.keyboard.press("Enter");
          await expect(menu).toHaveAttribute("aria-expanded", "true");
          await expect(login).toBeVisible();
          await expect(dialog.getByRole("button", { name: french ? "Langue Français" : "Language English" })).toBeVisible();
          await page.keyboard.press("Escape");
          await expect(menu).toHaveAttribute("aria-expanded", "false");
          await expect(menu).toBeFocused();
          await page.keyboard.press("Enter");
        } else {
          await expect(menu).toBeHidden();
          await expect(navigation).toBeVisible();
          await expect(header.getByRole("link", { name: french ? "Connexion" : "Log in", exact: true })).toBeVisible();
        }
        const play = navigation.getByRole("link", { name: french ? "Jouer" : "Play", exact: true });
        if (width >= 768) {
          await play.hover();
          await expect.poll(() => play.evaluate((element) => getComputedStyle(element, "::after").opacity)).toBe("0.4");
        }
        await play.focus();
        await page.keyboard.press("Enter");
        await expect(page).toHaveURL("/rooms");
        if (width < 768) {
          await expect(menu).toHaveAttribute("aria-expanded", "false");
          await menu.click();
        }
        await expect(play).toHaveAttribute("aria-current", "page");
        if (width >= 768) {
          await expect.poll(() => play.evaluate((element) => getComputedStyle(element, "::after").opacity)).toBe("1");
        }
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      });
    }
  });
}

for (const width of [360, 768, 1280]) {
  test(`compte à ${width} px : navigation, réglages et déconnexion`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    const octet = () => Math.floor(Math.random() * 254) + 1;
    await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
    await page.goto("/register");
    const name = `ag-${crypto.randomUUID().slice(0, 12)}`;
    await page.getByLabel("Nom d'utilisateur", { exact: true }).fill(name);
    await page.getByLabel("Mot de passe", { exact: true }).fill("Keyclue-e2e-9!R7vQ2");
    await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
    await expect(page).toHaveURL("/");

    const mobile = width < 768;
    const header = page.getByRole("banner");
    const toggle = header.getByRole("button", { name: mobile ? "Menu" : name, exact: true });
    const panel = mobile ? page.getByRole("dialog", { name: "Menu" }) : page.getByRole("region", { name: "Menu de compte" });
    await expect(panel).toBeHidden();
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(panel).toBeVisible();
    await expect(panel).toBeInViewport();
    await expect(panel.getByText(name, { exact: true })).toBeVisible();
    await expect(panel.getByRole("link", { name: "Mon dossier", exact: true })).toBeVisible();
    await expect(panel.getByRole("group", { name: "Réglages" })).toBeVisible();
    const logout = panel.getByRole("button", { name: "Se déconnecter", exact: true });
    await expect(logout).toBeVisible();
    if (mobile) {
      const close = panel.getByRole("button", { name: "Fermer le menu" });
      await expect(close).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(panel.getByRole("link", { name: "Jouer", exact: true })).toBeFocused();
      await page.locator("header a[href='/']").evaluate((element) => (element as HTMLElement).focus());
      await expect(panel.getByRole("link", { name: "Jouer", exact: true })).toBeFocused();
    } else {
      await expect(panel).toBeFocused();
    }
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(toggle).toBeFocused();

    await toggle.click();
    if (mobile) await page.mouse.click(5, 100);
    else await page.getByRole("heading", { level: 1 }).click();
    await expect(panel).toBeHidden();
    await toggle.click();
    await logout.click();
    await expect(panel).toBeHidden();
    if (mobile) {
      await toggle.click();
      await expect(panel.getByRole("link", { name: "Connexion", exact: true })).toBeVisible();
    } else {
      await expect(header.getByRole("link", { name: "Connexion", exact: true })).toBeVisible();
    }
  });
}
