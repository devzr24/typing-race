"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { io, type Socket } from "socket.io-client";
import { useFeedback } from "@/components/effects";
import type { ErrorCode } from "@/i18n/messages";
import type { ClientToServerEvents, ServerToClientEvents } from "@/lib/rooms/events";
import type { CreatedInvite, PublicInvite, PublicRoom } from "@/lib/rooms/types";
import type { HostCommand } from "@/lib/rooms/schemas";
import type { RaceSelf } from "@/lib/race/engine";
import { roomsPath } from "@/lib/routes";
import { createRaceStore, type TrackBonus } from "./race-track";

export type ConnectionState = "connecting" | "live" | "reconnecting";
export type RoomSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/** Connexion temps réel à une salle : état, abonnement Socket.IO et commandes de l'hôte. */
export function useRoomConnection({ initialRoom, selfId }: { initialRoom: PublicRoom; selfId: string }) {
  const router = useRouter();
  const { play } = useFeedback();
  const [room, setRoom] = useState<PublicRoom | null>(initialRoom);
  const [connection, setConnection] = useState<ConnectionState>("connecting");
  const [error, setError] = useState<ErrorCode | null>(null);
  const [actionError, setActionError] = useState<ErrorCode | null>(null);
  const [pending, setPending] = useState(false);
  const [invites, setInvites] = useState<PublicInvite[]>([]);
  const [createdInvites, setCreatedInvites] = useState<CreatedInvite[]>([]);
  const [raceSelf, setRaceSelf] = useState<RaceSelf | null>(null);
  const [raceStore] = useState(createRaceStore);
  const snapshot = useSyncExternalStore(raceStore.subscribe, raceStore.getViewSnapshot, raceStore.getViewSnapshot);
  const [bonuses, setBonuses] = useState<TrackBonus[]>([]);
  const [clockOffset, setClockOffset] = useState(0);
  const [raceConnection, setRaceConnection] = useState<{ socket: RoomSocket; revision: number } | null>(null);
  const socketRef = useRef<RoomSocket | null>(null);
  const raceStartsAt = useRef(initialRoom.race?.startsAt ?? 0);
  const code = initialRoom.code;
  const participantCount = useRef(initialRoom.participants.length);
  // Départ volontaire : la redirection vient de l'action, pas de l'avis « plus dans la salle ».
  const leaving = useRef(false);

  useEffect(() => {
    const socket: RoomSocket = io();
    socketRef.current = socket;
    function refreshInvites(update: PublicRoom) {
      if (!update.participants.some((p) => p.id === selfId && p.isHost)) return;
      socket.emit("room:command", { code, command: { type: "listInvites" } }, (response) => {
        if (response.ok && response.invites) setInvites(response.invites);
      });
    }

    // À chaque (re)connexion, on se réabonne à la salle : la place est conservée côté serveur.
    socket.on("connect", () => {
      socket.emit("room:watch", { code }, (response) => {
        if (response.ok) {
          setRoom(response.room);
          setError(null);
          setConnection("live");
          setRaceSelf(response.self ?? null);
          raceStore.setSnapshot(response.raceSnapshot ?? null);
          raceStartsAt.current = response.room.race?.startsAt ?? 0;
          setClockOffset(response.room.serverNow - Date.now());
          setRaceConnection((previous) => ({ socket, revision: (previous?.revision ?? 0) + 1 }));
          refreshInvites(response.room);
        } else {
          setError(response.error);
        }
      });
    });
    socket.on("disconnect", () => setConnection("reconnecting"));
    socket.on("connect_error", () => setConnection("reconnecting"));
    socket.on("race:self", setRaceSelf);
    // L'horloge est synchronisée au room:watch, sans invalider TypingZone à 10 Hz.
    socket.on("race:state", raceStore.setSnapshot);
    socket.on("race:bonus", (grant) => setBonuses((previous) => [...previous, { id: (previous.at(-1)?.id ?? 0) + 1, grant }]));
    socket.on("race:results", (results) => setRoom((previous) => previous ? { ...previous, status: "RESULTATS", results } : previous));
    socket.on("room:removed", (reason) => { if (!leaving.current) router.replace(roomsPath(reason)); });
    socket.on("room:update", (update) => {
      // Son discret quand un joueur arrive (si le son est activé).
      const count = update?.participants.length ?? 0;
      if (count > participantCount.current) play("join");
      participantCount.current = count;
      setRoom(update);
      if (update?.race) raceStartsAt.current = update.race.startsAt;
      // Une mise à jour antérieure au départ peut suivre race:self.
      if (update?.status === "EN_ATTENTE" && raceStartsAt.current > 0 && update.serverNow >= raceStartsAt.current) {
        setRaceSelf(null);
        raceStore.setSnapshot(null);
        setBonuses([]);
      }
      if (update) refreshInvites(update);
      if (update && !update.participants.some((p) => p.id === selfId)) setError("noLongerInRoom");
    });

    return () => {
      socketRef.current = null;
      socket.disconnect();
    };
  }, [code, selfId, play, router, raceStore]);

  function command(command: HostCommand) {
    const socket = socketRef.current;
    if (!socket?.connected) return setActionError("serverError");
    setPending(true);
    setActionError(null);
    socket.timeout(10000).emit("room:command", { code, command }, (error, response) => {
      setPending(false);
      if (error || !response) setActionError("serverError");
      else if (!response.ok) setActionError(response.error);
      else if (response.createdInvites) {
        const created = response.createdInvites;
        setCreatedInvites((previous) => [...previous, ...created]);
        setInvites((previous) => [...previous.filter((p) => !created.some((i) => i.id === p.id)), ...created]);
      }
    });
  }

  return {
    room, connection, error, actionError, pending, invites, createdInvites,
    raceSelf, raceStore, snapshot, bonuses, clockOffset, raceConnection,
    command, markLeaving: () => { leaving.current = true; },
  };
}
