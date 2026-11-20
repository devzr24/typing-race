import { describe, expect, it } from "vitest";
import { adjacentRevealSteps, parseRevealStep, revealSteps } from "./reveal-steps";

describe("pages des résultats", () => {
  it.each([null, "", "inconnue"])("ouvre la révélation par défaut (%s)", (value) => {
    expect(parseRevealStep(value)).toBe("revelation");
  });

  it.each(revealSteps)("reconnaît l'étape %s", (step) => {
    expect(parseRevealStep(step)).toBe(step);
  });

  it("respecte l'ordre et les bornes", () => {
    expect(adjacentRevealSteps("revelation")).toEqual({ previous: undefined, next: "rapport" });
    expect(adjacentRevealSteps("rapport")).toEqual({ previous: "revelation", next: "analyse" });
    expect(adjacentRevealSteps("analyse")).toEqual({ previous: "rapport", next: "suite" });
    expect(adjacentRevealSteps("suite")).toEqual({ previous: "analyse", next: undefined });
  });
});
