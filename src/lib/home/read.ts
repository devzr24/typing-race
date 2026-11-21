import { prisma } from "@/lib/prisma";
import { DISPATCH_LIMIT, formatCaseNumber, selectDispatches, type Dispatch } from "./dispatches";

export type HomeCases = { caseNumber: string | null; dispatches: Dispatch[] };

/**
 * Lecture seule, au rendu : numéro de la prochaine affaire et dernières dépêches.
 * Base indisponible → rien n'est affiché (jamais d'erreur de page).
 */
export async function readHomeCases(): Promise<HomeCases> {
  try {
    const total = await prisma.race.count();
    // Filtre en base : seules les courses gagnées par un membre ayant franchi la ligne.
    const races = await prisma.race.findMany({
      where: { results: { some: { rank: 1, kind: "UTILISATEUR", outcome: "TERMINE" } } },
      orderBy: [{ endedAt: "desc" }, { id: "desc" }],
      take: DISPATCH_LIMIT,
      select: {
        id: true,
        endedAt: true,
        results: { where: { rank: 1 }, select: { rank: true, kind: true, outcome: true, displayName: true, wpm: true } },
      },
    });
    // Numéro = total moins le nombre de courses plus récentes (mêmes critères d'ordre).
    const numbered = await Promise.all(races.map(async (race) => ({
      number: total - await prisma.race.count({
        where: { OR: [{ endedAt: { gt: race.endedAt } }, { endedAt: race.endedAt, id: { gt: race.id } }] },
      }),
      results: race.results,
    })));
    return { caseNumber: formatCaseNumber(total + 1), dispatches: selectDispatches(numbered) };
  } catch (error) {
    console.error("Lecture des affaires de l'accueil impossible", error);
    return { caseNumber: null, dispatches: [] };
  }
}
