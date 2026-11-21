import { expect, test } from "@playwright/test";
import { startShortRace } from "./helpers/race";

test.beforeEach(async ({ page }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

test("le champ conserve le mot courant, bloque le collage et se vide à l'espace validé", async ({ page }) => {
  test.setTimeout(60000);
  await startShortRace(page);
  const raceText = page.getByRole("region", { name: "Texte de la course" });
  const text = await raceText.locator(".race-text-source").innerText();
  const firstWord = text.slice(0, text.indexOf(" "));
  const prefix = firstWord.slice(0, Math.min(2, firstWord.length));
  const input = page.getByLabel("Zone de frappe", { exact: true });
  await input.focus();
  await page.keyboard.type(prefix, { delay: 100 });
  await expect(input).toHaveValue(prefix);
  // En mode correction, la faute n'entre pas dans le champ mais reste surlignée dans le texte.
  const expected = text[prefix.length];
  await page.keyboard.type(expected === "x" ? "z" : "x");
  await expect(raceText.locator("span.text-alert")).toHaveCount(1);
  await expect(input).toHaveValue(prefix);
  const progress = page.getByRole("progressbar", { name: "Progression" });
  const position = await progress.getAttribute("aria-valuenow");
  const segments = await raceText.innerHTML();
  const prevented = await input.evaluate((element, text) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", text);
    const paste = new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true });
    const drop = new DragEvent("drop", { dataTransfer: clipboardData, bubbles: true, cancelable: true });
    const beforeInput = new InputEvent("beforeinput", { inputType: "insertFromPaste", data: text, bubbles: true, cancelable: true });
    return [paste, drop, beforeInput].map((event) => !element.dispatchEvent(event));
  }, text);
  expect(prevented).toEqual([true, true, true]);
  await expect(input).toHaveValue(prefix);
  await expect(progress).toHaveAttribute("aria-valuenow", position!);
  expect(await raceText.innerHTML()).toBe(segments);
  await page.keyboard.type(firstWord.slice(prefix.length), { delay: 100 });
  await expect(input).toHaveValue(firstWord);
  await page.keyboard.type(" ");
  await expect(input).toHaveValue("");
});
