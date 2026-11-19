export const GRADES = [
  { id: "recrue", minWpm: 0 },
  { id: "enqueteur", minWpm: 30 },
  { id: "inspecteur", minWpm: 50 },
  { id: "commissaire", minWpm: 70 },
  { id: "legende", minWpm: 90 },
] as const;

export type GradeId = (typeof GRADES)[number]["id"];

export function gradeProgress(bestWpm: number): number {
  const { grade, next } = detectiveGrade(bestWpm);
  const current = GRADES.find((step) => step.id === grade)!;
  if (!next) return 1;
  const wpm = Number.isFinite(bestWpm) ? Math.max(0, bestWpm) : 0;
  return (wpm - current.minWpm) / (next.minWpm - current.minWpm);
}

export function detectiveGrade(bestWpm: number): { grade: GradeId; next: { grade: GradeId; minWpm: number } | null } {
  const wpm = Number.isFinite(bestWpm) && bestWpm >= 0 ? bestWpm : 0;
  let index = 0;
  while (index + 1 < GRADES.length && wpm >= GRADES[index + 1].minWpm) index++;
  const next = GRADES[index + 1];
  return { grade: GRADES[index].id, next: next ? { grade: next.id, minWpm: next.minWpm } : null };
}
