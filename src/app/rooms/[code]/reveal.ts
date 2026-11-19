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
  const defeated = results.filter((result) => result.isBot && result.id !== winner?.id).flatMap((result) => {
    const bot = characters.get(result.id);
    return bot ? [{ result, image: characterImage(botImageId(bot), "defaite") }] : [];
  });
  return {
    title: !winner ? "unsolved" as const : character?.camp === "cercle" ? "escaped" as const : "solved" as const,
    winner,
    localWon,
    impactImage: winner
      ? character ? characterImage(botImageId(character), "victoire") : "/characters/kei-victoire.webp"
      : "/characters/kei-reflexion.webp",
    defeated: defeated.slice(0, 3),
    remainingDefeated: Math.max(0, defeated.length - 3),
    reactionImage: localWon ? "/characters/kei-surpris.webp" : "/characters/kei-reflexion.webp",
  };
}
