import type { PublicParticipant, RoomBot } from "@/lib/rooms/types";

export function botPickerState(bots: readonly RoomBot[], participants: readonly Pick<PublicParticipant, "isSpectator">[], capacity: number) {
  const levels: Record<RoomBot["level"], { count: number; lastId: string | null }> = {
    NOOB: { count: 0, lastId: null },
    BEGINNER: { count: 0, lastId: null },
    INTERMEDIATE: { count: 0, lastId: null },
    EXPERT: { count: 0, lastId: null },
    IMPOSSIBLE: { count: 0, lastId: null },
  };
  for (const bot of bots) {
    levels[bot.level].count++;
    levels[bot.level].lastId = bot.id;
  }
  const occupied = participants.filter((participant) => !participant.isSpectator).length + bots.length;
  return { levels, occupied, freePlaces: Math.max(0, capacity - occupied) };
}
