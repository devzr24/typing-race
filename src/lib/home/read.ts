import { prisma } from "@/lib/prisma";
import { formatCaseNumber, selectDispatches, type Dispatch } from "./dispatches";

export type HomeCases = { caseNumber: string | null; dispatches: Dispatch[] };

/**
 * Lecture seule, au rendu : numéro de la prochaine affaire et dernières dépêches.
 * Base indisponible → rien n'est affiché (jamais d'erreur de page).
 */
export async function readHomeCases(): Promise<HomeCases> {
  try {
    const [total, races] = await Promise.all([
      prisma.race.count(),
      prisma.race.findMany({
        orderBy: [{ endedAt: "desc" }, { id: "desc" }],
        take: 40,
        select: { results: { where: { rank: 1 }, select: { rank: true, kind: true, displayName: true, wpm: true } } },
      }),
    ]);
    return { caseNumber: formatCaseNumber(total + 1), dispatches: selectDispatches(races, total) };
  } catch (error) {
    console.error("Lecture des affaires de l'accueil impossible", error);
    return { caseNumber: null, dispatches: [] };
  }
}
