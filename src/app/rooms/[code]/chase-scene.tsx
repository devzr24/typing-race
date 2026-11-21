"use client";

import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { Eye } from "lucide-react";
import { PaperCard } from "@/components/ui/paper-card";
import { accuracy } from "@/lib/race/metrics";
import { botCharacters } from "@/lib/bots/characters";
import { RaceTrack } from "./race-track";
import { TypingZone } from "./typing-zone";
import { botDisplayName, RoomExit, RoomTeam, type RoomSceneProps } from "./room-scene-parts";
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
  const resultTitle = selfRacer?.status === "finished"
    ? format(m.race.finishedRank, { rank: format(m.race.ordinals[ordinal], { rank: number.format(rank) }) })
    : m.race.provisional;
  const characters = botCharacters(room.bots);
  const waiting = snapshot?.racers.filter((racer) => racer.status === "racing")
    .map((racer) => {
      const bot = racer.isBot ? characters.get(racer.id) : undefined;
      return format(m.race.waitingRacer, { name: bot ? botDisplayName(m, bot, locale) : racer.name, progress: percent.format(racer.progress) });
    }) ?? [];
  const isSpectator = room.participants.some((p) => p.id === selfId && p.isSpectator);
  const correct = raceSelf ? room.config.errorMode === "CORRECTION" ? raceSelf.position : Math.max(0, raceSelf.position - raceSelf.errors) : 0;
  return <>
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
      <div>
        <p className="text-sm text-mist">{m.race.chase}</p>
        <h1 className="text-2xl font-semibold sm:text-3xl">{m.race.caseName} <span className="font-mono">{code}</span></h1>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {isSpectator ? <p className="flex items-center gap-2 text-sm text-mist"><Eye size={18} aria-hidden="true" />{m.race.observer}</p> : null}
        <p className="border-l-4 border-cyan bg-card px-3 py-2 font-display text-xl font-semibold">{m.race.statuses.racing}</p>
      </div>
    </header>
      {room.status === "EN_COURSE" && room.race ? <>
        <div className="flex flex-col gap-3">
          {!isSpectator && selfRacer && selfRacer.status !== "racing" ? <section aria-label={resultTitle}>
            <PaperCard tilt={0} className="max-w-xl border-t-4 border-paper-ink">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl font-semibold">{resultTitle}</h2>
                <p className="border border-paper-ink px-2 py-1 text-sm font-semibold">{m.race.statuses[selfRacer.status]}</p>
              </div>
              <div aria-live="polite">
                {waiting.length ? <p className="mb-4 break-words text-sm">{format(m.race.waitingFor, { racers: new Intl.ListFormat(locale).format(waiting) })}</p> : null}
              </div>
              <dl className="grid grid-cols-3 gap-3 tabular-nums">
                <div><dt className="text-sm">{m.race.netMpm}</dt><dd className="font-display text-4xl font-semibold">{number.format(selfRacer.mpm)}</dd></div>
                {raceSelf ? <div><dt className="text-sm">{m.race.accuracy}</dt><dd className="font-display text-4xl font-semibold">{percent.format(accuracy(correct, correct + raceSelf.errors) / 100)}</dd></div> : null}
                <div><dt className="text-sm">{m.race.progress}</dt><dd className="font-display text-4xl font-semibold">{percent.format(selfRacer.progress)}</dd></div>
              </dl>
            </PaperCard>
          </section> : !isSpectator && raceSelf && raceConnection ? <TypingZone
            key={`${room.race.startsAt}:${raceConnection.revision}`} self={raceSelf} selfId={selfId} code={code}
            startsAt={room.race.startsAt} clockOffset={clockOffset} errorMode={room.config.errorMode}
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
