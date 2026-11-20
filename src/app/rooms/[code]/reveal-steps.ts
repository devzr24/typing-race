export const revealSteps = ["revelation", "rapport", "analyse", "suite"] as const;
export type RevealStep = typeof revealSteps[number];

export function parseRevealStep(value: string | null): RevealStep {
  return revealSteps.find((step) => step === value) ?? "revelation";
}

export function adjacentRevealSteps(step: RevealStep): { previous: RevealStep | undefined; next: RevealStep | undefined } {
  const index = revealSteps.indexOf(step);
  return { previous: revealSteps[index - 1], next: revealSteps[index + 1] };
}
