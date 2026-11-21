"use client";

import Image from "next/image";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import { PlayerCard } from "@/components/ui/player-card";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import { botCharacters, botImageId, characterImage, type BotCharacter } from "@/lib/bots/characters";
import { leaveRoomAction } from "@/lib/rooms/actions";
import type { PublicRoom } from "@/lib/rooms/types";
import type { HostCommand } from "@/lib/rooms/schemas";

export type RoomSceneProps = {
  room: PublicRoom;
  selfId: string;
  isHost: boolean;
  commandsDisabled: boolean;
  command: (command: HostCommand) => void;
  markLeaving: () => void;
};

export function botDisplayName(m: Messages, bot: BotCharacter, locale: string) {
  const names = m.characters[bot.character];
  return bot.sidekick ? format(m.room.sidekickNumber, {
    name: names.sidekick, number: new Intl.NumberFormat(locale).format(bot.sidekickNumber!),
  }) : names.name;
}

export function RoomTeam({ room, selfId, isHost, commandsDisabled, command, busts = false }: Omit<RoomSceneProps, "markLeaving"> & { busts?: boolean }) {
  const { locale, m } = useI18n();
  const [kickId, setKickId] = useState<string | null>(null);
  const kickTarget = room.participants.find((p) => p.id === kickId) ?? null;
  const characters = botCharacters(room.bots);
  return <section aria-labelledby="participants-title" className="flex min-w-0 flex-col gap-3">
    <h2 id="participants-title" className="text-xl font-semibold">{format(m.room.participants, { count: new Intl.NumberFormat(locale).format(room.participants.length + (room.status !== "EN_COURSE" ? room.bots.length : 0)) })}</h2>
    <ul className="grid gap-3 sm:grid-cols-2">
      {room.participants.map((p) => <li key={p.id} className="participant-card min-w-0">
        <PlayerCard camp="agence" campLabel={m.characters.camps.agence} name={p.displayName} icon={characterImage("recrue", "icone")}>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Avatar name={p.displayName} image={p.image} />
            {p.id === selfId ? <span>{m.room.you}</span> : null}
            {p.isGuest ? <span>{m.room.guest}</span> : null}
            {p.isSpectator ? <span>{m.room.spectator}</span> : null}
            {p.isHost ? <span className="font-semibold text-cyan">{m.room.host}</span> : null}
          </div>
          {isHost && p.id !== selfId ? <Button variant="danger" disabled={commandsDisabled} onClick={() => setKickId(p.id)}>{m.room.kick}</Button> : null}
        </PlayerCard>
      </li>)}
      {room.status !== "EN_COURSE" ? room.bots.map((bot) => {
        const character = characters.get(bot.id)!;
        return <li key={bot.id} className="min-w-0">
          {busts && !character.sidekick ? <div className="character-portrait" data-camp={character.camp}>
            <Image src={characterImage(botImageId(character), "neutre")} alt="" width={512} height={512} className="mx-auto h-40 w-full object-contain object-bottom sm:h-48" />
          </div> : null}
          <PlayerCard camp={character.camp} campLabel={m.characters.camps[character.camp]} name={botDisplayName(m, character, locale)} icon={characterImage(botImageId(character), "icone")}>
            <p className="text-sm"><span>{m.room.bot}</span> {m.room.botLevels[bot.level]}</p>
            {isHost ? <Button variant="discreet" disabled={commandsDisabled} onClick={() => command({ type: "removeBot", id: bot.id })}>{m.room.removeBot}</Button> : null}
          </PlayerCard>
        </li>;
      }) : null}
    </ul>
    <ConfirmDialog open={kickTarget !== null} onCancel={() => setKickId(null)} onClose={() => setKickId(null)}
      onConfirm={() => {
        if (!kickTarget || commandsDisabled) return;
        command({ type: "kick", id: kickTarget.id });
        setKickId(null);
      }}
      title={format(m.room.confirmKick, { name: kickTarget?.displayName ?? "" })}
      description={format(m.room.kickDescription, { name: kickTarget?.displayName ?? "" })}
      confirmLabel={format(m.room.kickLabel, { name: kickTarget?.displayName ?? "" })}
      cancelLabel={m.room.cancel} confirmDisabled={commandsDisabled} />
  </section>;
}

export function RoomExit({ room, isHost, commandsDisabled, command, markLeaving }: Omit<RoomSceneProps, "selfId">) {
  const { m } = useI18n();
  const [confirmClose, setConfirmClose] = useState(false);
  return <div className="flex flex-wrap gap-3">
    {room.status !== "RESULTATS" || !room.results ? <form action={leaveRoomAction} onSubmit={() => markLeaving()}>
      <input type="hidden" name="code" value={room.code} />
      <Button type="submit">{m.room.leave}</Button>
    </form> : null}
    {isHost ? <Button variant="danger" disabled={commandsDisabled} onClick={() => setConfirmClose(true)}>{m.room.close}</Button> : null}
    <ConfirmDialog open={confirmClose} onCancel={() => setConfirmClose(false)}
      onConfirm={() => {
        if (commandsDisabled) return;
        command({ type: "close" });
        setConfirmClose(false);
      }}
      title={m.room.confirmClose} description={m.room.closeDescription}
      confirmLabel={m.room.close} cancelLabel={m.room.cancel} confirmDisabled={commandsDisabled} />
  </div>;
}
