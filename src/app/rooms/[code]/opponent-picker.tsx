"use client";

import Image from "next/image";
import { Panel } from "@/components/ui/panel";
import { useI18n } from "@/i18n/client";
import { characterImage, levelCharacters } from "@/lib/bots/characters";
import type { RoomBot } from "@/lib/rooms/types";
import type { HostCommand } from "@/lib/rooms/schemas";

export function OpponentPicker({ disabled, command }: {
  disabled: boolean; command: (command: HostCommand) => void;
}) {
  const { m } = useI18n();
  return <Panel>
    <h2 id="opponents-title" className="mb-3 text-xl font-semibold">{m.room.opponentPicker}</h2>
    <div role="group" aria-labelledby="opponents-title" className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
      {(Object.keys(levelCharacters) as RoomBot["level"][]).map((level) => {
        const { character, camp } = levelCharacters[level];
        return <button key={level} type="button" disabled={disabled} onClick={() => command({ type: "addBot", level })}
          className="opponent-card player-card flex min-w-0 flex-col items-center gap-2 rounded-xl border border-line bg-night p-3 text-center disabled:opacity-50"
          data-camp={camp}>
          <Image src={characterImage(character, "icone")} alt="" width={80} height={80} className="player-icon rounded-full" />
          <span className="font-display text-xl font-semibold">{m.characters[character].name}</span>
          <span className="text-sm">{m.room.bot} {m.room.botLevels[level]}</span>
          <span className="player-camp text-sm">{m.characters.camps[camp]}</span>
          <span className="text-sm underline">{m.room.addBot}</span>
        </button>;
      })}
    </div>
  </Panel>;
}
