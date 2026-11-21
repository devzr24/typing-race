"use client";

import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { useEffect, useState } from "react";
import { Eye, Timer } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { Stamp } from "@/components/ui/stamp";
import { TextLink } from "@/components/ui/text-link";
import { accuracy } from "@/lib/race/metrics";
import { RaceTrack } from "./race-track";
import { TypingZone } from "./typing-zone";
import { RoomExit, RoomTeam, type RoomSceneProps } from "./room-scene-parts";
import type { useRoomConnection } from "./use-room-connection";

type RaceConnection = ReturnType<typeof useRoomConnection>;
export function ChaseScene(props: RoomSceneProps & Pick<RaceConnection, "raceSelf" | "raceStore" | "snapshot" | "bonuses" | "clockOffset" | "raceConnection" | "connection">) {
  const { room, selfId, raceSelf, raceStore, snapshot, bonuses, clockOffset, raceConnection, connection } = props;
  const { locale, m } = useI18n();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const code = room.code;
  const selfRacer = snapshot?.racers.find((racer) => racer.id === selfId);
  const finished = snapshot?.racers.filter((racer) => racer.status === "finished")
    .sort((a, b) => (a.finishMs ?? Infinity) - (b.finishMs ?? Infinity)) ?? [];
  const rank = finished.findIndex((racer) => racer.id === selfId) + 1;
  const ordinal = new Intl.PluralRules(locale, { type: "ordinal" }).select(rank);
  const resultStamp = selfRacer?.status === "finished"
    ? format(m.race.ordinals[ordinal], { rank: number.format(rank) })
    : selfRacer ? m.race.statuses[selfRacer.status] : "";
  const waiting = snapshot?.racers.filter((racer) => racer.status === "racing").length ?? 0;
  const waitingPlural = new Intl.PluralRules(locale).select(waiting);
  const unmeasured = selfRacer?.status === "abandoned" && selfRacer.progress === 0
    && (!raceSelf || (raceSelf.position === 0 && raceSelf.errors === 0));
  const isSpectator = room.participants.some((p) => p.id === selfId && p.isSpectator);
  const correct = raceSelf ? room.config.errorMode === "CORRECTION" ? raceSelf.position : Math.max(0, raceSelf.position - raceSelf.errors) : 0;
  return <>
    {room.race ? <LiveRaceBanner key={room.race.startsAt} startsAt={room.race.startsAt} serverNow={room.serverNow} clockOffset={clockOffset} timeLimitSec={room.config.timeLimitSec} /> : null}
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
      <div>
        <p className="text-sm text-mist">{m.race.chase}</p>
        <h1 className="text-2xl font-semibold sm:text-3xl">{m.race.caseName} <span className="font-mono">{code}</span></h1>
      </div>
      {isSpectator ? <p className="flex items-center gap-2 text-sm text-mist"><Eye size={18} aria-hidden="true" />{m.race.observer}</p> : null}
    </header>
      {room.status === "EN_COURSE" && room.race ? <>
        <div className="flex flex-col gap-3">
          {!isSpectator && selfRacer && selfRacer.status !== "racing" ? <section aria-label={m.race.closed}>
            <Panel className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="self-start bg-paper p-4 text-paper-ink sm:self-center"><Stamp>{resultStamp}</Stamp></div>
              <div className="min-w-0 flex-1">
                <h2 className="mb-4 text-2xl font-semibold">{m.race.closed}</h2>
                <dl className="grid grid-cols-3 gap-2 tabular-nums">
                  <div><dt className="text-sm text-mist">{m.race.netMpm}</dt><dd className="font-display text-3xl font-semibold sm:text-4xl">{unmeasured ? <><span aria-hidden="true">{m.race.unavailable}</span><span className="sr-only">{m.race.unmeasured}</span></> : number.format(selfRacer.mpm)}</dd></div>
                  {raceSelf ? <div><dt className="text-sm text-mist">{m.race.accuracy}</dt><dd className="font-display text-3xl font-semibold sm:text-4xl">{unmeasured ? <><span aria-hidden="true">{m.race.unavailable}</span><span className="sr-only">{m.race.unmeasured}</span></> : percent.format(accuracy(correct, correct + raceSelf.errors) / 100)}</dd></div> : null}
                  <div><dt className="text-sm text-mist">{m.race.progress}</dt><dd className="font-display text-3xl font-semibold sm:text-4xl">{percent.format(selfRacer.progress)}</dd></div>
                </dl>
                <div aria-live="polite">
                  {waiting ? <TextLink href="#race-track" className="mt-3 px-0">{format(m.race.continues[waitingPlural === "one" ? "one" : "other"], { count: number.format(waiting) })}</TextLink> : null}
                </div>
              </div>
            </Panel>
          </section> : !isSpectator && raceSelf && raceConnection ? <TypingZone
            key={`${room.race.startsAt}:${raceConnection.revision}`} self={raceSelf} selfId={selfId} code={code}
            startsAt={room.race.startsAt} clockOffset={clockOffset} errorMode={room.config.errorMode}
            bonus={bonuses.filter((bonus) => bonus.grant.playerId === selfId).at(-1)}
            socket={raceConnection.socket} connected={connection === "live"} /> : null}
        </div>
        <RaceTrack store={raceStore} selfId={selfId} bonuses={bonuses} bots={room.bots} isSpectator={isSpectator} />
      </> : null}

    <details className="group rounded-lg border border-line bg-night">
      <summary className="min-h-11 cursor-pointer px-4 py-3">{format(m.room.participants, { count: number.format(room.participants.length) })}</summary>
      <div className="border-t border-line p-4"><RoomTeam {...props} /></div>
    </details>
    <RoomExit {...props} />
  </>;
}

function LiveRaceBanner({ startsAt, serverNow, clockOffset, timeLimitSec }: { startsAt: number; serverNow: number; clockOffset: number; timeLimitSec: number | null }) {
  const { m } = useI18n();
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now() + clockOffset), 1000);
    return () => clearInterval(timer);
  }, [clockOffset]);
  const elapsed = Math.max(0, Math.floor((now - startsAt) / 1000));
  const seconds = timeLimitSec === null ? elapsed : Math.max(0, timeLimitSec - elapsed);
  const time = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  return <div className="race-live flex flex-wrap items-center justify-between gap-3 border-t-2 border-cyan pt-3">
    <p className="flex items-center gap-2 text-sm font-semibold text-cyan"><span className="race-live-dot" aria-hidden="true" />{m.race.live}</p>
    <p className="flex items-center gap-2 text-sm">
      {timeLimitSec !== null ? <Timer size={18} aria-hidden="true" /> : null}
      <span>{timeLimitSec === null ? m.race.elapsed : m.race.remaining}</span>
      <span className="font-mono tabular-nums">{time}</span>
    </p>
  </div>;
}
