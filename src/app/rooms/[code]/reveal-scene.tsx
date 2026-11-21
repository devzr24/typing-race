"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Avatar } from "@/components/avatar";
import { RaceReport, RaceAnalysis } from "@/components/race-results";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { PaperCard } from "@/components/ui/paper-card";
import { StepNav } from "@/components/ui/step-nav";
import { Stamp } from "@/components/ui/stamp";
import { useI18n } from "@/i18n/client";
import { errorText, format } from "@/i18n/format";
import type { ErrorCode } from "@/i18n/messages";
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
import { adjacentRevealSteps, parseRevealStep, revealSteps, type RevealStep } from "./reveal-steps";
import type { CreatedInvite, PublicInvite } from "@/lib/rooms/types";

export function RevealScene(props: RoomSceneProps & { invites: PublicInvite[]; createdInvites: CreatedInvite[]; actionError: ErrorCode | null }) {
  const { room, selfId, isHost, commandsDisabled, command, markLeaving, actionError } = props;
  const { locale, m } = useI18n();
  const searchParams = useSearchParams();
  const step = parseRevealStep(searchParams.get("etape"));
  const { previous, next } = adjacentRevealSteps(step);
  const title = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  const actionBar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView({ block: "start" });
  }, [step]);
  useEffect(() => {
    const bar = actionBar.current;
    if (!bar) return;
    const update = () => document.documentElement.style.setProperty("--reveal-actions-height", `${bar.getBoundingClientRect().height}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--reveal-actions-height");
    };
  }, []);
  function navigate(target: RevealStep) {
    if (target === step) return;
    window.history.pushState(null, "", `?etape=${target}`);
  }
  function followStep(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(parseRevealStep(new URL(event.currentTarget.href).searchParams.get("etape")));
  }
  const [rememberedBots, setRememberedBots] = useState(room.bots);
  const bots = rememberBots(rememberedBots, room.bots);
  if (bots !== rememberedBots) setRememberedBots(bots);
  const characters = botCharacters(bots);
  const outcome = revealOutcome(room.results ?? [], bots, selfId);
  const displayName = (racer: ResultRow) => {
    const bot = racer.isBot ? characters.get(racer.id) : undefined;
    return bot ? botDisplayName(m, bot, locale) : racer.name;
  };
  const results = room.results?.map((racer) => ({ ...racer, name: displayName(racer) }));
  return <div className={mangaFont.variable + " reveal-scene flex min-w-0 flex-col gap-4"}>
    <h1 id="reveal-title" ref={title} tabIndex={-1} className="scroll-mt-4 text-xl font-semibold">{m.room.revealSteps[step]}</h1>
    <StepNav label={m.room.revealSteps.label} active={step} onNavigate={followStep}
      items={revealSteps.map((value, index) => ({ value, label: m.room.revealSteps[value], number: new Intl.NumberFormat(locale).format(index + 1) }))} />
    <div key={step} className="reveal-page flex min-w-0 flex-col gap-4">
    {step === "revelation" && room.results ? <section aria-labelledby="reveal-title" className="min-w-0">
      <div className="reveal-board">
        <section className="reveal-panel reveal-impact" aria-labelledby="reveal-winner">
          <h2 id="reveal-winner" className="text-xl font-semibold">{m.room.reveal.winner}</h2>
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
          <h2 id="reveal-defeated" className="text-xl font-semibold">{m.room.reveal.defeated}</h2>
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
          <p className="text-xl font-semibold">{m.room.reveal[outcome.title]}{outcome.localWon ? <span className="mt-2 block text-base">{m.room.reveal.localWin}</span> : null}</p>
        </section>
      </div>
    </section> : null}
    {step === "rapport" ? <>
      {room.participants.some((participant) => participant.id === selfId && !participant.isSpectator)
        && room.results && !room.results.some((racer) => racer.id === selfId) ? <Banner>{m.room.arrivedAfterCase}</Banner> : null}
      {results ? <PaperCard tilt={0} className="investigation-report flex flex-col gap-6 sm:p-6">
      <RaceReport results={results} selfId={selfId}
        caseNumber={room.code}
        botIcons={Object.fromEntries([...characters].map(([id, bot]) => [id, characterImage(botImageId(bot), "icone")]))}
        canOpen={room.participants.some((p) => p.id === selfId && !p.isGuest)} />
      </PaperCard> : null}
    </> : null}
    {step === "analyse" && results ? <PaperCard tilt={0} className="investigation-report flex flex-col gap-6 sm:p-6">
      <RaceAnalysis results={results} selfId={selfId} />
    </PaperCard> : null}
    {step === "suite" ? <>
    <RoomDossier room={room} headingLevel={2} />
    {isHost ? <RoomInvitations {...props} /> : null}
    <div className="grid items-start gap-4 md:grid-cols-2">
      <RoomTeam {...props} />
      <RoomConfiguration room={room} isHost={isHost} editable={isHost && !commandsDisabled} command={command} />
    </div>
    {isHost ? <OpponentPicker room={room} disabled={commandsDisabled} command={command} /> : null}
    <RoomExit {...props} />
    </> : null}
    <div className="flex items-center justify-between gap-3">
      {previous ? <Button variant="discreet" onClick={() => navigate(previous)}>{m.room.revealSteps.previous}</Button> : <span />}
      {next ? <Button variant={isHost ? "secondary" : "primary"} onClick={() => navigate(next)}>{m.room.revealSteps.next}</Button> : null}
    </div>
    </div>
    <div ref={actionBar} className="sticky bottom-0 z-20 border-t border-line bg-night pb-[env(safe-area-inset-bottom)]">
      {actionError ? <Banner variant="error">{errorText(m, actionError)}</Banner> : null}
      <div className="flex items-center justify-between gap-2 py-3">
        {isHost ? <Button variant="primary" disabled={commandsDisabled} onClick={() => command({ type: "reset" })}>{m.room.newRace}</Button>
          : <p className="min-w-0 text-sm text-mist">{m.room.revealSteps.waitingForHost}</p>}
        <form action={leaveRoomAction} onSubmit={() => { markLeaving(); }} className="shrink-0">
          <input type="hidden" name="code" value={room.code} />
          <Button type="submit" variant="secondary">{m.room.leave}</Button>
        </form>
      </div>
    </div>
  </div>;
}
