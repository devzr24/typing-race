"use client";

import Image from "next/image";
import { Avatar } from "@/components/avatar";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { botCharacters, botImageId, characterImage } from "@/lib/bots/characters";
import { RaceCountdown } from "./room-configuration";
import { botDisplayName, RoomExit, type RoomSceneProps } from "./room-scene-parts";
import { mangaFont } from "./manga-font";

export function FaceOffScene(props: RoomSceneProps) {
  const { room } = props;
  const { locale, m } = useI18n();
  const characters = botCharacters(room.bots);
  const hasCercle = [...characters.values()].some((bot) => bot.camp === "cercle");
  return <div className={`${mangaFont.variable} flex min-w-0 flex-col gap-4`}>
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-semibold">{m.room.faceOff}</h1>
      <p className="font-mono text-sm text-mist">{format(m.room.title, { code: room.code })}</p>
    </header>
    <div className="face-off-stage">
      <div className="face-off-arena">
        {(["agence", "cercle"] as const).map((camp) => <section key={camp} data-camp={camp} className="face-off-camp character-portrait" aria-labelledby={`camp-${camp}`}>
          <h2 id={`camp-${camp}`} className="relative text-center text-2xl font-bold">{m.characters.camps[camp]}</h2>
          <ul className="relative grid content-start gap-3">
            {camp === "agence" ? room.participants.map((p) => <li key={p.id} className="flex min-w-0 flex-wrap items-center justify-center gap-2 text-center">
              <Avatar name={p.displayName} image={p.image} />
              <span className="min-w-0 break-all">{p.displayName}</span>
              {p.isSpectator ? <span className="text-sm">{m.room.spectator}</span> : null}
            </li>) : null}
            {room.bots.filter((bot) => characters.get(bot.id)!.camp === camp).map((bot, index) => {
              const character = characters.get(bot.id)!;
              return <li key={bot.id} className="min-w-0 text-center">
                {index === 0 ? <Image src={characterImage(botImageId(character), "neutre")} alt="" width={512} height={512} className="mx-auto h-40 w-full object-contain object-bottom sm:h-64" /> : null}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Image src={characterImage(botImageId(character), "icone")} alt="" width={32} height={32} className="player-icon rounded-full" />
                  <p className="min-w-0 break-words font-semibold">{botDisplayName(m, character, locale)}</p>
                </div>
                <p className="text-sm">{m.room.bot} {m.room.botLevels[bot.level]}</p>
              </li>;
            })}
            {camp === "cercle" && !hasCercle ? <li className="text-center">
              <Image src={characterImage("corbeau", "neutre")} alt="" width={512} height={512} className="mx-auto h-52 w-full object-contain object-bottom sm:h-80" />
              <p className="break-words font-display text-xl font-semibold">{m.characters.corbeau.name}</p>
            </li> : null}
          </ul>
        </section>)}
        <p className="face-off-vs font-manga" aria-hidden="true">{m.room.versus}</p>
      </div>
      <div className="face-off-countdown">
        {room.race ? <RaceCountdown key={room.race.startsAt} startsAt={room.race.startsAt} serverNow={room.serverNow} /> : null}
      </div>
    </div>
    <RoomExit {...props} />
  </div>;
}
