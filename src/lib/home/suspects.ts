import { levelCharacters } from "@/lib/bots/characters";
import { BOT_LEVELS } from "@/lib/bots/levels";
import type { RoomBot } from "@/lib/rooms/types";

export type Suspect = {
  id: "kei" | "corbeau" | (typeof levelCharacters)[RoomBot["level"]]["character"];
  camp: "agence" | "cercle";
  /** Niveau de bot (cinq niveaux seulement) ; Kei et Monsieur Corbeau n'en ont pas. */
  level: RoomBot["level"] | null;
  /** Vitesse du bot en MPM nets, tirée de levels.ts. */
  wpm: { min: number; max: number } | null;
};

/** Les sept personnages : Kei, les cinq bots dans l'ordre de leur niveau, puis Monsieur Corbeau. */
export function suspects(): Suspect[] {
  const bots = (Object.keys(levelCharacters) as RoomBot["level"][]).map((level): Suspect => {
    const { minWpm, maxWpm } = BOT_LEVELS[level.toLowerCase() as Lowercase<RoomBot["level"]>];
    return { id: levelCharacters[level].character, camp: levelCharacters[level].camp, level, wpm: { min: minWpm, max: maxWpm } };
  });
  return [{ id: "kei", camp: "agence", level: null, wpm: null }, ...bots, { id: "corbeau", camp: "cercle", level: null, wpm: null }];
}
