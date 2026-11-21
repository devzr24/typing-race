import { getRealtimeServer } from "@/server/realtime";
import { roomStore } from "@/lib/rooms/prisma-store";
import { listLobbyRooms } from "@/lib/rooms/service";

export type HomeCounters = { agents: number | null; rooms: number | null };

/** Identités distinctes connectées à Socket.IO ; `null` si le serveur temps réel est absent. */
async function onlineAgents(): Promise<number | null> {
  const io = getRealtimeServer();
  if (!io) return null;
  const sockets = await io.fetchSockets();
  return new Set(sockets.flatMap((socket) => socket.data.identity ? [socket.data.identity.key as string] : [])).size;
}

/** Compteurs de l'accueil, en lecture seule ; une donnée manquante ou nulle vaut `null` (masquée). */
export async function readCounters(): Promise<HomeCounters> {
  const [agents, rooms] = await Promise.all([
    onlineAgents().catch(() => null),
    listLobbyRooms(roomStore).then((list) => list.length).catch(() => null),
  ]);
  return { agents: agents || null, rooms: rooms || null };
}
