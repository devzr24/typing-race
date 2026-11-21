"use client";

import { useSearchParams } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { KeiBubble } from "@/components/ui/kei-bubble";
import { PaperCard } from "@/components/ui/paper-card";
import { Stamp } from "@/components/ui/stamp";
import { useI18n } from "@/i18n/client";
import { errorText, format } from "@/i18n/format";
import { joinRoomAction, type RoomFormState } from "@/lib/rooms/actions";
import type { ClientToServerEvents, ServerToClientEvents } from "@/lib/rooms/events";
import { isJoinable } from "@/lib/rooms/state-machine";
import type { LobbyRoom } from "@/lib/rooms/types";

export function LobbyView({ initialRooms }: { initialRooms: LobbyRoom[] }) {
  const { locale, m } = useI18n();
  const number = new Intl.NumberFormat(locale);
  const [rooms, setRooms] = useState(initialRooms);
  const searchParams = useSearchParams();
  const rawLanguage = searchParams.get("langue") ?? "";
  const rawComplexity = searchParams.get("niveau") ?? "";
  const language = ["FR", "EN"].includes(rawLanguage) ? rawLanguage : "";
  const complexity = ["FACILE", "MOYEN", "DIFFICILE"].includes(rawComplexity) ? rawComplexity : "";
  function setFilter(name: "langue" | "niveau", value: string) {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(name, value);
    else url.searchParams.delete(name);
    window.history.replaceState(null, "", url);
  }
  useEffect(() => {
    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io();
    socket.on("connect", () => socket.emit("lobby:watch", setRooms));
    socket.on("lobby:update", setRooms);
    return () => { socket.disconnect(); };
  }, []);
  const filtered = rooms.filter((r) => (!language || r.textLanguage === language) && (!complexity || r.complexity === complexity));
  return <>
    {rooms.length ? <div className="flex flex-col gap-3">
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-medium">{m.room.configLabels.textLanguage}</legend>
        <div className="flex flex-wrap gap-2">
          {(["", "FR", "EN"] as const).map((value) => <button key={value} type="button" className="filter-chip" aria-pressed={language === value} onClick={() => setFilter("langue", value)}>
            {value ? m.room.configOptions[value] : m.lobby.all}
          </button>)}
        </div>
      </fieldset>
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-medium">{m.room.configLabels.complexity}</legend>
        <div className="flex flex-wrap gap-2">
          {(["", "FACILE", "MOYEN", "DIFFICILE"] as const).map((value) => <button key={value} type="button" className="filter-chip" aria-pressed={complexity === value} onClick={() => setFilter("niveau", value)}>
            {value ? m.room.configOptions[value] : m.lobby.all}
          </button>)}
        </div>
      </fieldset>
    </div> : null}
    <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2" aria-live="polite">
      {filtered.map((room, index) => <li key={room.code} className="flex min-w-0 flex-col gap-3">
        <PaperCard tilt={index % 2 === 0 ? -1 : 1} className={`flex grow flex-col gap-2 ${isJoinable(room) ? "" : "opacity-60"}`}>
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-xl"><span className="font-mono">{room.code}</span></h3>
            <Stamp>{m.lobby.states[room.status]}</Stamp>
          </div>
          <p>{[
            format(m.lobby.places, { count: number.format(room.count), capacity: number.format(room.capacity) }),
            m.room.configOptions[room.textLanguage],
            m.room.configOptions[room.complexity],
            format(m.lobby.wordCount, { count: number.format(room.wordCount) }),
            room.timeLimitSec === null ? m.lobby.noTimeLimit : format(m.lobby.timeLimit, { seconds: number.format(room.timeLimitSec) }),
          ].join(" · ")}</p>
          {room.botLevels.length ? <p>{format(m.lobby.bots, { levels: [...new Set(room.botLevels)].map((level) => m.room.botLevels[level]).join(", ") })}</p> : null}
          <p>{format(m.lobby.host, { name: room.hostName })}</p>
          {isJoinable(room) ? null : <p className="text-sm">{m.lobby.joinAtResults}</p>}
        </PaperCard>
        {isJoinable(room) ? <LobbyJoin room={room} /> : null}
      </li>)}
    </ul>
    {!rooms.length ? <KeiBubble label={m.lobby.noOpenCases}>{m.lobby.noOpenCasesHint}</KeiBubble> : !filtered.length ? <p>{m.lobby.empty}</p> : null}
  </>;
}

function LobbyJoin({ room }: { room: LobbyRoom }) {
  const { m } = useI18n();
  const [state, action, pending] = useActionState(joinRoomAction, {} as RoomFormState);
  return <form action={action} className="flex flex-col gap-2">
    <input type="hidden" name="code" value={room.code} />
    {state.error ? <Banner variant="error">{errorText(m, state.error)}</Banner> : null}
    {state.currentCode ? <Button type="submit" variant="secondary" name="leaveCurrent" value="true" disabled={pending}>
      {format(m.home.leaveAndJoin, { code: state.currentCode })}
    </Button> : null}
    {room.count >= room.capacity ? <label className="flex min-h-11 items-center gap-2"><input className="accent-cyan" name="spectator" value="true" type="checkbox" defaultChecked />{m.room.joinSpectator}</label> : null}
    <Button type="submit" variant="secondary" disabled={pending}>{m.home.join}</Button>
  </form>;
}
