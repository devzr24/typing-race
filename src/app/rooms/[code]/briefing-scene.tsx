"use client";

import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { PaperCard } from "@/components/ui/paper-card";
import { Stamp } from "@/components/ui/stamp";
import { useI18n } from "@/i18n/client";
import { errorText } from "@/i18n/format";
import { launchError } from "@/lib/rooms/state-machine";
import type { CreatedInvite, PublicInvite, PublicRoom } from "@/lib/rooms/types";
import { RoomConfiguration } from "./room-configuration";
import { CopyButton, RoomInvitations } from "./room-invitations";
import { OpponentPicker } from "./opponent-picker";
import { RoomExit, RoomTeam, type RoomSceneProps } from "./room-scene-parts";

export function RoomDossier({ room, headingLevel = 1 }: { room: PublicRoom; headingLevel?: 1 | 2 }) {
  const { m } = useI18n();
  const Heading = headingLevel === 1 ? "h1" : "h2";
  return <PaperCard tilt={0} className="case-dossier flex flex-col gap-2 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Heading className="text-2xl font-semibold">{room.status === "EN_ATTENTE" ? m.room.briefing : m.room.codeLabel}</Heading>
      <Stamp>{m.lobby.states[room.status]}</Stamp>
    </div>
    <p className="text-sm">{m.room.codeLabel}</p>
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      <span className="font-mono text-3xl font-semibold tracking-[0.2em] sm:text-4xl">{room.code}</span>
      <CopyButton text={room.code} />
    </div>
    <p className="text-sm">{room.visibility === "PRIVEE" ? m.room.privateHint : m.room.shareHint}</p>
  </PaperCard>;
}

export function BriefingScene(props: RoomSceneProps & { invites: PublicInvite[]; createdInvites: CreatedInvite[] }) {
  const { room, isHost, commandsDisabled, command } = props;
  const { m } = useI18n();
  const startError = launchError(room);
  return <div className="briefing-desk flex min-w-0 flex-col gap-4">
    <RoomDossier room={room} />
    <div className="flex flex-col gap-2 sm:items-start">
      {isHost ? <>
        <Button variant="primary" disabled={!!startError || commandsDisabled}
          aria-describedby={startError ? "start-reason" : undefined} onClick={() => command({ type: "start" })}>{m.room.launchCase}</Button>
        {startError ? <p id="start-reason" role="status" className="text-sm text-mist">{errorText(m, startError)}</p> : null}
      </> : <Banner>{m.room.waitingForChief}</Banner>}
    </div>
    {isHost ? <RoomInvitations {...props} /> : null}
    <div className="grid items-start gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
      <RoomTeam {...props} busts />
      <RoomConfiguration room={room} isHost={isHost} editable={isHost && !commandsDisabled} command={command} />
    </div>
    {isHost ? <OpponentPicker room={room} disabled={commandsDisabled} command={command} /> : null}
    <RoomExit {...props} />
  </div>;
}
