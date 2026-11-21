export const DISPATCH_LIMIT = 8;

/** Course terminée telle que lue en base : seul le résultat de rang 1 est utile. `number` = rang chronologique (1 = la première). */
export type FinishedRace = {
  number: number;
  results: readonly {
    rank: number;
    kind: "UTILISATEUR" | "INVITE" | "BOT";
    outcome: "TERMINE" | "TEMPS_ECOULE" | "ABANDON";
    displayName: string;
    wpm: number;
  }[];
};

export type Dispatch = { number: string; name: string; wpm: number };

/** Numéro d'affaire sur quatre chiffres, comme dans l'archive du dossier (« 0042 »). */
export function formatCaseNumber(n: number): string {
  return String(n).padStart(4, "0");
}

/**
 * Dépêches du bandeau, de la course la plus récente à la plus ancienne. Seuls les vainqueurs
 * UTILISATEUR ayant franchi la ligne (ni invités, ni bots, ni temps écoulé ou abandon) sont retenus ;
 * le code de la salle n'est jamais exposé.
 */
export function selectDispatches(races: readonly FinishedRace[]): Dispatch[] {
  const dispatches: Dispatch[] = [];
  for (const race of races) {
    const winner = race.results.find((result) => result.rank === 1);
    if (winner?.kind !== "UTILISATEUR" || winner.outcome !== "TERMINE") continue;
    dispatches.push({ number: formatCaseNumber(race.number), name: winner.displayName, wpm: Math.round(winner.wpm) });
    if (dispatches.length === DISPATCH_LIMIT) break;
  }
  return dispatches;
}
