"use client";

import { RaceResults } from "@/components/race-results";
import { Banner } from "@/components/ui/banner";
import { buttonClass, primaryButtonClass } from "@/components/form-field";
import { useI18n } from "@/i18n/client";
import { leaveRoomAction } from "@/lib/rooms/actions";
import { RoomConfiguration } from "./room-configuration";
import { RoomDossier } from "./briefing-scene";
import { RoomTeam, RoomExit, type RoomSceneProps } from "./room-scene-parts";
import { RoomInvitations } from "./room-invitations";
import { OpponentPicker } from "./opponent-picker";
import { mangaFont } from "./manga-font";
import type { CreatedInvite, PublicInvite } from "@/lib/rooms/types";

export function RevealScene(props: RoomSceneProps & { invites: PublicInvite[]; createdInvites: CreatedInvite[] }) {
  const { room, selfId, isHost, commandsDisabled, command, markLeaving } = props;
  const { m } = useI18n();
  return <div className={mangaFont.variable + " flex flex-col gap-4"}>
    {room.results && !room.results.some((racer) => racer.id === selfId) ? <Banner>{m.room.arrivedAfterCase}</Banner> : null}
    <RoomDossier room={room} />
    {isHost ? <RoomInvitations {...props} /> : null}
      {room.results ? <RaceResults results={room.results} selfId={selfId}
        canOpen={room.participants.some((p) => p.id === selfId && !p.isGuest)}
        actions={<>
          {isHost ? <button type="button" className={`${primaryButtonClass} min-h-11`} disabled={commandsDisabled}
            onClick={() => command({ type: "reset" })}>{m.room.newRace}</button> : null}
          <form action={leaveRoomAction} onSubmit={() => { markLeaving(); }}>
            <input type="hidden" name="code" value={room.code} />
            <button type="submit" className={`${buttonClass} min-h-11`}>{m.room.backHome}</button>
          </form>
        </>} /> : null}


    {!isHost ? <Banner>{m.room.waitingForChief}</Banner> : null}
    <div className="grid items-start gap-4 md:grid-cols-2">
      <RoomTeam {...props} />
      <RoomConfiguration room={room} isHost={isHost} editable={isHost && !commandsDisabled} command={command} />
    </div>
    {isHost ? <OpponentPicker disabled={commandsDisabled} command={command} /> : null}
    <RoomExit {...props} />
  </div>;
}
