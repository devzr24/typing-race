import { describe, expect, it } from "vitest";
import { nextTabIndex } from "./tab-navigation";

describe("navigation clavier des onglets", () => {
  it.each([
    ["ArrowLeft", 0, 2], ["ArrowLeft", 2, 1],
    ["ArrowRight", 2, 0], ["ArrowRight", 0, 1],
    ["Home", 2, 0], ["End", 0, 2],
  ])("%s depuis %i sélectionne %i", (key, current, expected) => {
    expect(nextTabIndex(key, current, 3)).toBe(expected);
  });

  it("conserve l'unique onglet et accepte une liste vide", () => {
    for (const key of ["ArrowLeft", "ArrowRight", "Home", "End"]) {
      expect(nextTabIndex(key, 0, 1)).toBe(0);
      expect(nextTabIndex(key, 0, 0)).toBeNull();
    }
  });

  it.each(["Tab", "Enter", "Escape", "ArrowDown", "a"])("laisse %s au navigateur", (key) => {
    expect(nextTabIndex(key, 1, 3)).toBeNull();
  });
});
