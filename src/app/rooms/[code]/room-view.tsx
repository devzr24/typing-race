"use client";

import { TextLink } from "@/components/ui/text-link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CircleAlert } from "lucide-react";
import { Banner } from "@/components/ui/banner";
import { useI18n } from "@/i18n/client";
import { errorText, format } from "@/i18n/format";
import type { PublicRoom } from "@/lib/rooms/types";
import { roomsPath } from "@/lib/routes";
import { BriefingScene } from "./briefing-scene";
import { FaceOffScene } from "./face-off-scene";
import { ChaseScene } from "./chase-scene";
import { RevealScene } from "./reveal-scene";
import { useRoomConnection } from "./use-room-connection";

export function RoomView({ initialRoom, selfId }: { initialRoom: PublicRoom; selfId: string }) {
  const { m } = useI18n();
  const code = initialRoom.code;
  const state = useRoomConnection({ initialRoom, selfId });
  const { room, connection, error, actionError, pending, command, markLeaving, invites, createdInvites } = state;
  const searchParams = useSearchParams();
  const selfIsHost = room?.participants.some((p) => p.id === selfId && p.isHost) ?? false;
  const [wasHost, setWasHost] = useState(selfIsHost);
  const [seenStatus, setSeenStatus] = useState(room?.status);
  const [nowHost, setNowHost] = useState(false);
  // Annonce le transfert d'hôte jusqu'au prochain changement de statut (jamais au premier rendu).
  if (room?.status !== seenStatus) { setSeenStatus(room?.status); setNowHost(false); }
  if (selfIsHost !== wasHost) { setWasHost(selfIsHost); setNowHost(selfIsHost); }
  useEffect(() => {
    if (room?.status === "RESULTATS" || !searchParams.has("etape")) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("etape");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }, [room?.status, searchParams]);

  if (error || !room) {
    return (
      <>
        <h1 className="text-2xl font-semibold">{format(m.room.title, { code })}</h1>
        <p role="alert" className="flex items-start gap-2 text-alert"><CircleAlert size={18} className="shrink-0" aria-hidden="true" />{errorText(m, error ?? "roomClosed")}</p>
        <TextLink href={roomsPath()}>
          {m.room.backHome}
        </TextLink>
      </>
    );
  }


  const props = {
    room, selfId, command, markLeaving,
    isHost: selfIsHost,
    commandsDisabled: pending || connection !== "live",
  };
  return <>
    {nowHost && selfIsHost ? <Banner>{m.room.nowHost}</Banner> : null}
    {connection !== "live" ? <Banner>{m.room[connection]}</Banner> : null}
    {connection === "live" && (room.status === "EN_ATTENTE" || room.status === "RESULTATS") ? <p role="status" className="text-sm text-mist">{m.room.live}</p> : null}
    {actionError && room.status !== "RESULTATS" ? <Banner variant="error">{errorText(m, actionError)}</Banner> : null}
    {room.status === "EN_ATTENTE" ? <BriefingScene {...props} invites={invites} createdInvites={createdInvites} /> : null}
    {room.status === "DECOMPTE" ? <FaceOffScene {...props} /> : null}
    {room.status === "EN_COURSE" ? <ChaseScene {...state} {...props} /> : null}
    {room.status === "RESULTATS" ? <RevealScene {...props} invites={invites} createdInvites={createdInvites} actionError={actionError} /> : null}
  </>;
}
