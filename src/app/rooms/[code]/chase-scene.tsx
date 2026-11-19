"use client";

import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { RaceTrack } from "./race-track";
import { TypingZone } from "./typing-zone";
import { RoomExit, RoomTeam, type RoomSceneProps } from "./room-scene-parts";
import type { useRoomConnection } from "./use-room-connection";

type RaceConnection = ReturnType<typeof useRoomConnection>;
export function ChaseScene(props: RoomSceneProps & Pick<RaceConnection, "raceSelf" | "raceStore" | "snapshot" | "bonuses" | "clockOffset" | "raceConnection" | "connection">) {
  const { room, selfId, raceSelf, raceStore, snapshot, bonuses, clockOffset, raceConnection, connection } = props;
  const { locale, m } = useI18n();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const code = room.code;
  const selfRacer = snapshot?.racers.find((racer) => racer.id === selfId);
  const isSpectator = room.participants.some((p) => p.id === selfId && p.isSpectator);
  return <>
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line pb-3">
      <h1 className="text-lg font-medium sm:text-xl">{m.race.statuses.racing}</h1>
      <p className="font-mono text-sm text-mist">{format(m.room.title, { code })}</p>
    </header>
      {room.status === "EN_COURSE" && room.race ? <>
        <div className="flex flex-col gap-3">
          {!isSpectator && selfRacer && selfRacer.status !== "racing" ? <section aria-label={m.race.provisional} className="rounded border border-line bg-card p-4">
            <h2 className="text-lg font-medium">{m.race.provisional}</h2>
            <p>{m.race.statuses[selfRacer.status]}</p>
            <p>{m.race.netMpm}: {number.format(selfRacer.mpm)}</p>
          </section> : !isSpectator && raceSelf && raceConnection ? <TypingZone
            key={`${room.race.startsAt}:${raceConnection.revision}`} self={raceSelf} selfId={selfId} code={code}
            startsAt={room.race.startsAt} clockOffset={clockOffset} errorMode={room.config.errorMode}
            socket={raceConnection.socket} connected={connection === "live"} /> : null}
        </div>
        <RaceTrack store={raceStore} selfId={selfId} bonuses={bonuses} />
      </> : null}

    <details className="group rounded-lg border border-line bg-night">
      <summary className="min-h-11 cursor-pointer px-4 py-3">{format(m.room.participants, { count: number.format(room.participants.length) })}</summary>
      <div className="border-t border-line p-4"><RoomTeam {...props} /></div>
    </details>
    <RoomExit {...props} />
  </>;
}
