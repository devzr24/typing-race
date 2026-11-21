import { botCharacters, botImageId, characterImage } from "@/lib/bots/characters";
import type { ResultRow } from "@/lib/race/results-visuals";
import type { RoomBot } from "@/lib/rooms/types";

export function rememberBots(previous: RoomBot[], current: RoomBot[]): RoomBot[] {
  const knownIds = new Set(previous.map((bot) => bot.id));
  const added = current.filter((bot) => !knownIds.has(bot.id));
  return added.length ? [...previous, ...added] : previous;
}

/** Seulement les coureurs de cette affaire : Corbeau n'est jamais un adversaire ici. */
export function revealOutcome(results: readonly ResultRow[], bots: readonly RoomBot[], selfId: string) {
  const characters = botCharacters(bots);
  const winner = results.find((result) => result.rank === 1 && result.status === "finished");
  const character = winner?.isBot ? characters.get(winner.id) : undefined;
  const localWon = winner?.id === selfId;
  const local = results.find((result) => result.id === selfId);
  const others = [...results].sort((a, b) => a.rank - b.rank).filter((result) => result.id !== selfId).map((result) => {
    const bot = result.isBot ? characters.get(result.id) : undefined;
    return { result, image: bot ? characterImage(botImageId(bot), result.id === winner?.id ? "victoire" : "defaite") : undefined };
  });
  return {
    title: !winner ? "unsolved" as const : character?.camp === "cercle" ? "escaped" as const : "solved" as const,
    winner,
    winnerCamp: character?.camp ?? (winner && !winner.isBot ? "agence" as const : undefined),
    local: local ? {
      result: local,
      reaction: localWon ? "won" as const : local.status === "finished" ? "beaten" as const : local.status,
    } : undefined,
    impactImage: winner
      ? character ? characterImage(botImageId(character), "victoire") : "/characters/kei-victoire.webp"
      : "/characters/kei-reflexion.webp",
    others: others.slice(0, 6),
    remainingOthers: Math.max(0, others.length - 6),
    reactionImage: localWon ? "/characters/kei-surpris.webp" : "/characters/kei-reflexion.webp",
  };
}
