"use client";

import Image from "next/image";
import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { buttonClass } from "@/components/form-field";
import { Panel } from "@/components/ui/panel";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { botCharacters, characterImage, levelCharacters, type BotCharacter } from "@/lib/bots/characters";
import { botPickerState } from "@/lib/bots/picker";
import type { PublicRoom, RoomBot } from "@/lib/rooms/types";
import type { HostCommand } from "@/lib/rooms/schemas";
import { botDisplayName } from "./room-scene-parts";

export function OpponentPicker({ room, disabled, command }: {
  room: PublicRoom;
  disabled: boolean; command: (command: HostCommand) => void;
}) {
  const { locale, m } = useI18n();
  const number = new Intl.NumberFormat(locale);
  const { levels, occupied, freePlaces } = botPickerState(room.bots, room.participants, room.capacity);
  const ids = room.bots.map((bot) => bot.id);
  const [remembered, setRemembered] = useState<{ ids: string[]; joined: BotCharacter[] }>({ ids, joined: [] });
  if (ids.length !== remembered.ids.length || ids.some((id, index) => id !== remembered.ids[index])) {
    const characters = botCharacters(room.bots);
    setRemembered({ ids, joined: ids.filter((id) => !remembered.ids.includes(id)).map((id) => characters.get(id)!) });
  }
  return <Panel>
    <h2 id="opponents-title" className="mb-3 text-xl font-semibold">{m.room.opponentPicker}</h2>
    <div aria-live="polite" aria-atomic="true" className="sr-only">{remembered.joined.map((bot) => format(m.room.botJoins, {
      name: botDisplayName(m, bot, locale), camp: m.characters.camps[bot.camp],
    })).join(". ")}</div>
    {freePlaces === 0 ? <p id="opponents-full" className="mb-3 text-sm">{format(m.room.roomFullCount, { count: number.format(occupied), capacity: number.format(room.capacity) })}</p> : null}
    <div role="group" aria-labelledby="opponents-title" className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
      {(Object.keys(levelCharacters) as RoomBot["level"][]).map((level) => {
        const { character, camp } = levelCharacters[level];
        const { count, lastId } = levels[level];
        const namedBot = { name: m.characters[character].name, level: m.room.botLevels[level] };
        return <div key={level}
          className="opponent-card player-card flex min-w-0 flex-col items-center gap-2 rounded-xl border border-line bg-night p-3 text-center"
          data-camp={camp}>
          <Image src={characterImage(character, "icone")} alt="" width={80} height={80} className="player-icon rounded-full" />
          <span className="font-display text-xl font-semibold">{m.characters[character].name}</span>
          <span className="text-sm">{m.room.bot} {m.room.botLevels[level]}</span>
          <span className="player-camp text-sm">{m.characters.camps[camp]}</span>
          <div className="flex items-center gap-1">
            <button type="button" className={`${buttonClass} min-w-11 px-2`} disabled={disabled || count === 0}
              aria-label={format(m.room.removeBotNamed, namedBot)}
              onClick={() => { if (lastId) command({ type: "removeBot", id: lastId }); }}>
              <Minus size={20} aria-hidden="true" />
            </button>
            <span className="min-w-4 tabular-nums">{number.format(count)}</span>
            <button type="button" className={`${buttonClass} min-w-11 px-2`} disabled={disabled || freePlaces === 0}
              aria-label={format(m.room.addBotNamed, namedBot)} aria-describedby={freePlaces === 0 ? "opponents-full" : undefined}
              onClick={() => command({ type: "addBot", level })}>
              <Plus size={20} aria-hidden="true" />
            </button>
          </div>
          {count > 0 ? <span className={`flex items-center gap-1 text-sm ${camp === "cercle" ? "text-cercle" : "text-cyan"}`}>
            <Check size={18} aria-hidden="true" />{m.room.inTeam}
          </span> : null}
        </div>;
      })}
    </div>
  </Panel>;
}
