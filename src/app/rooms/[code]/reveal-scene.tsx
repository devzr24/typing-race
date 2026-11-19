"use client";

import Image from "next/image";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { RaceResults } from "@/components/race-results";
import { Banner } from "@/components/ui/banner";
import { Stamp } from "@/components/ui/stamp";
import { buttonClass, primaryButtonClass } from "@/components/form-field";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { botCharacters, botImageId, characterImage } from "@/lib/bots/characters";
import type { ResultRow } from "@/lib/race/results-visuals";
import { leaveRoomAction } from "@/lib/rooms/actions";
import { RoomConfiguration } from "./room-configuration";
import { RoomDossier } from "./briefing-scene";
import { botDisplayName, RoomTeam, RoomExit, type RoomSceneProps } from "./room-scene-parts";
import { RoomInvitations } from "./room-invitations";
import { OpponentPicker } from "./opponent-picker";
import { mangaFont } from "./manga-font";
import { rememberBots, revealOutcome } from "./reveal";
import type { CreatedInvite, PublicInvite } from "@/lib/rooms/types";

export function RevealScene(props: RoomSceneProps & { invites: PublicInvite[]; createdInvites: CreatedInvite[] }) {
  const { room, selfId, isHost, commandsDisabled, command, markLeaving } = props;
  const { locale, m } = useI18n();
  const [rememberedBots, setRememberedBots] = useState(room.bots);
  const bots = rememberBots(rememberedBots, room.bots);
  if (bots !== rememberedBots) setRememberedBots(bots);
  const characters = botCharacters(bots);
  const outcome = revealOutcome(room.results ?? [], bots, selfId);
  const displayName = (racer: ResultRow) => {
    const bot = racer.isBot ? characters.get(racer.id) : undefined;
    return bot ? botDisplayName(m, bot, locale) : racer.name;
  };
  return <div className={mangaFont.variable + " flex flex-col gap-4"}>
    <h1 id="reveal-title" className="text-xl font-semibold">{m.room.reveal.title}</h1>
    {room.participants.some((participant) => participant.id === selfId && !participant.isSpectator)
      && room.results && !room.results.some((racer) => racer.id === selfId) ? <Banner>{m.room.arrivedAfterCase}</Banner> : null}
    {room.results ? <section aria-labelledby="reveal-title" className="min-w-0">
      <div className="reveal-board">
        <section className="reveal-panel reveal-impact" aria-labelledby="reveal-winner">
          <h3 id="reveal-winner" className="text-xl font-semibold">{m.room.reveal.winner}</h3>
          <Image src={outcome.impactImage} alt="" width={512} height={512} className="mx-auto h-56 w-full object-contain object-bottom sm:h-72" />
          {outcome.winner ? <>
            <p aria-hidden="true" className="break-words font-manga text-4xl sm:text-6xl">{displayName(outcome.winner)}</p>
            <p className="mt-3 flex items-center gap-3 break-words text-xl font-semibold">
              {!outcome.winner.isBot ? <span className="shrink-0 text-ink"><Avatar name={outcome.winner.name} image={outcome.winner.image} /></span> : null}
              <span className="min-w-0 break-words">{displayName(outcome.winner)}</span>
            </p>
          </> : <p>{m.room.reveal.noFinisher}</p>}
        </section>
        <section className="reveal-panel reveal-defeated" aria-labelledby="reveal-defeated">
          <h3 id="reveal-defeated" className="text-xl font-semibold">{m.room.reveal.defeated}</h3>
          {outcome.defeated.length ? <>
            <ul className="mt-3 grid grid-cols-3 gap-2">
              {outcome.defeated.map(({ result, image }) => <li key={result.id} className="min-w-0 text-center">
                <Image src={image} alt="" width={512} height={512} className="h-28 w-full object-contain object-bottom sm:h-36" />
                <p className="break-words text-sm font-semibold">{displayName(result)}</p>
              </li>)}
            </ul>
            {outcome.remainingDefeated ? <p className="mt-2 text-right font-semibold">{format(m.room.reveal.more, { count: new Intl.NumberFormat(locale).format(outcome.remainingDefeated) })}</p> : null}
          </> : <figure className="mt-3">
            <Image src={outcome.reactionImage} alt="" width={512} height={512} className="mx-auto h-36 w-full object-contain object-bottom" />
            <figcaption className="text-sm">{m.room.reveal.reaction}</figcaption>
          </figure>}
        </section>
        <section className="reveal-panel reveal-verdict flex flex-col items-center justify-center gap-4 text-center">
          <Stamp aria-hidden="true" className="max-w-full break-words py-2"><span className="font-manga text-3xl sm:text-4xl">{m.room.reveal[outcome.title]}</span></Stamp>
          <p role="status" className="text-xl font-semibold">{m.room.reveal[outcome.title]}{outcome.localWon ? <span className="mt-2 block text-base">{m.room.reveal.localWin}</span> : null}</p>
        </section>
      </div>
    </section> : null}
    {room.results ? <RaceResults results={room.results.map((racer) => ({ ...racer, name: displayName(racer) }))} selfId={selfId}
        caseNumber={room.code}
        botIcons={Object.fromEntries([...characters].map(([id, bot]) => [id, characterImage(botImageId(bot), "icone")]))}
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
    <RoomDossier room={room} headingLevel={2} />
    {isHost ? <RoomInvitations {...props} /> : null}
    <div className="grid items-start gap-4 md:grid-cols-2">
      <RoomTeam {...props} />
      <RoomConfiguration room={room} isHost={isHost} editable={isHost && !commandsDisabled} command={command} />
    </div>
    {isHost ? <OpponentPicker disabled={commandsDisabled} command={command} /> : null}
    <RoomExit {...props} />
  </div>;
}
