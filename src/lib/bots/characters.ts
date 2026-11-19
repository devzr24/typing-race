import type { RoomBot } from "@/lib/rooms/types";

export const levelCharacters = {
  NOOB: { character: "pepin", camp: "cercle" },
  BEGINNER: { character: "bourdon", camp: "agence" },
  INTERMEDIATE: { character: "doc-vega", camp: "agence" },
  EXPERT: { character: "onyx", camp: "cercle" },
  IMPOSSIBLE: { character: "fantome", camp: "cercle" },
} as const;

export type BotCharacter = {
  character: (typeof levelCharacters)[RoomBot["level"]]["character"];
  camp: "agence" | "cercle";
  sidekick: boolean;
  sidekickNumber?: number;
};
export type CharacterId = BotCharacter["character"] | "corbeau" | "complice" | "recrue";

export function botCharacters(bots: readonly RoomBot[]): Map<string, BotCharacter> {
  const counts = new Map<RoomBot["level"], number>();
  return new Map(bots.map((bot) => {
    const count = (counts.get(bot.level) ?? 0) + 1;
    counts.set(bot.level, count);
    return [bot.id, {
      ...levelCharacters[bot.level],
      sidekick: count > 1,
      ...(count > 1 ? { sidekickNumber: count } : {}),
    }];
  }));
}

export function characterImage(id: CharacterId, expression: "icone" | "neutre" | "victoire" | "defaite") {
  return `/characters/${id}-${id === "corbeau" && (expression === "victoire" || expression === "defaite") ? "neutre" : expression}.webp`;
}

export function botImageId(bot: BotCharacter): CharacterId {
  return bot.sidekick ? bot.camp === "cercle" ? "complice" : "recrue" : bot.character;
}
