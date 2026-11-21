export const DISPATCH_LIMIT = 8;

/** Course terminée telle que lue en base : seul le résultat de rang 1 est utile. */
export type FinishedRace = {
  results: readonly { rank: number; kind: "UTILISATEUR" | "INVITE" | "BOT"; displayName: string; wpm: number }[];
};

export type Dispatch = { number: string; name: string; wpm: number };

/** Numéro d'affaire sur quatre chiffres, comme dans l'archive du dossier (« 0042 »). */
export function formatCaseNumber(n: number): string {
  return String(n).padStart(4, "0");
}

/**
 * Dépêches du bandeau : `races` est trié de la plus récente à la plus ancienne et `total` est le
 * nombre de courses de la base ; la plus ancienne est l'affaire n° 1. Seuls les vainqueurs
 * UTILISATEUR (ni invités, ni bots) sont retenus ; le code de la salle n'est jamais exposé.
 */
export function selectDispatches(races: readonly FinishedRace[], total: number): Dispatch[] {
  const dispatches: Dispatch[] = [];
  for (const [index, race] of races.entries()) {
    const winner = race.results.find((result) => result.rank === 1);
    if (winner?.kind !== "UTILISATEUR") continue;
    dispatches.push({ number: formatCaseNumber(total - index), name: winner.displayName, wpm: Math.round(winner.wpm) });
    if (dispatches.length === DISPATCH_LIMIT) break;
  }
  return dispatches;
}
