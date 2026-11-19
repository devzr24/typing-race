import { describe, expect, it } from "vitest";
import { detectiveGrade, gradeProgress } from "./grade";

describe("grade de détective", () => {
  it.each([
    [0, "recrue", { grade: "enqueteur", minWpm: 30 }],
    [29.9, "recrue", { grade: "enqueteur", minWpm: 30 }],
    [30, "enqueteur", { grade: "inspecteur", minWpm: 50 }],
    [49.9, "enqueteur", { grade: "inspecteur", minWpm: 50 }],
    [50, "inspecteur", { grade: "commissaire", minWpm: 70 }],
    [69.9, "inspecteur", { grade: "commissaire", minWpm: 70 }],
    [70, "commissaire", { grade: "legende", minWpm: 90 }],
    [89.9, "commissaire", { grade: "legende", minWpm: 90 }],
    [90, "legende", null],
    [120, "legende", null],
  ] as const)("attribue le grade à %s MPM", (wpm, grade, next) => {
    expect(detectiveGrade(wpm)).toEqual({ grade, next });
  });

  it.each([NaN, Infinity, -Infinity, -1, -0.1])("revient à recrue pour %s", (wpm) => {
    expect(detectiveGrade(wpm)).toEqual({ grade: "recrue", next: { grade: "enqueteur", minWpm: 30 } });
  });
});

describe("progression vers le prochain grade", () => {
  it.each([
    [0, 0], [15, 0.5], [29.9, 29.9 / 30], [30, 0], [40, 0.5],
    [50, 0], [60, 0.5], [70, 0], [80, 0.5], [90, 1], [120, 1],
    [NaN, 0], [Infinity, 0], [-Infinity, 0], [-1, 0],
  ])("calcule la progression à %s MPM", (wpm, expected) => {
    expect(gradeProgress(wpm)).toBeCloseTo(expected);
  });
});
