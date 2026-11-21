"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Avatar } from "@/components/avatar";
import { RaceReport, RaceAnalysis, RacePermalink, ordinal } from "@/components/race-results";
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
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const integer = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const seconds = new Intl.NumberFormat(locale, { style: "unit", unit: "second", maximumFractionDigits: 1 });
  const winnerBot = bots.find((bot) => bot.id === outcome.winner?.id);
  return <div className={mangaFont.variable + " reveal-scene flex min-w-0 flex-col gap-4"}>
    <h1 id="reveal-title" ref={title} tabIndex={-1} className="scroll-mt-4 text-xl font-semibold">{m.room.revealSteps[step]}</h1>
    <StepNav label={m.room.revealSteps.label} active={step} onNavigate={followStep}
      items={revealSteps.map((value, index) => ({ value, label: m.room.revealSteps[value], number: new Intl.NumberFormat(locale).format(index + 1) }))} />
    <div key={step} className="reveal-page flex min-w-0 flex-col gap-4">
    {step === "revelation" && room.results ? <section aria-labelledby="reveal-title" className="min-w-0">
      <div className="reveal-board">
        <section className="reveal-panel reveal-impact" aria-labelledby="reveal-winner">
          <h2 id="reveal-winner" className="text-xl font-semibold">{m.room.reveal.impact}</h2>
          <span aria-hidden="true" className="reveal-sfx font-manga">{m.room.reveal.impactSound}</span>
          <Image src={outcome.impactImage} alt="" width={512} height={512} className="mx-auto h-56 w-full object-contain object-bottom sm:h-72" />
          {outcome.winner ? <>
            <p className="mt-3 flex items-center justify-center gap-3">
              {!outcome.winner.isBot ? <span className="reveal-photo shrink-0 text-ink"><Avatar name={outcome.winner.name} image={outcome.winner.image} /></span> : null}
              <span className="min-w-0 break-words font-manga text-4xl sm:text-6xl">{displayName(outcome.winner)}</span>
            </p>
            <p className="mt-3 bg-paper p-2 text-center text-sm">
              {winnerBot ? format(m.room.reveal.botProfile, { level: m.room.botLevels[winnerBot.level] }) : outcome.winner.isBot ? m.room.bot : m.room.reveal.human}
              {outcome.winnerCamp ? <> · {m.characters.camps[outcome.winnerCamp]}</> : null}
              {" · "}{number.format(outcome.winner.netMpm)} {m.race.mpm}{" · "}
              {outcome.winner.elapsedMs === undefined ? m.results.unavailable : seconds.format(outcome.winner.elapsedMs / 1000)}
            </p>
          </> : <p>{m.room.reveal.noFinisher}</p>}
        </section>
        {outcome.local ? <section className="reveal-panel reveal-you" aria-labelledby="reveal-you">
          <h2 id="reveal-you" className="text-xl font-semibold">{m.room.reveal.you}</h2>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <Stamp className="py-2 text-3xl">{outcome.local.result.status === "finished"
              ? format(m.room.reveal.place, { rank: ordinal(outcome.local.result.rank, locale, m.race.ordinals), total: integer.format(room.results.length) })
              : m.results.outcomes[outcome.local.result.status]}</Stamp>
            <Image src={outcome.reactionImage} alt="" width={512} height={512} className="h-24 w-24 object-contain" />
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-3">
            {[[m.race.netMpm, number.format(outcome.local.result.netMpm)], [m.race.accuracy, percent.format(outcome.local.result.accuracy / 100)]].map(([label, value]) => <div key={label}>
              <dt className="text-sm">{label}</dt><dd className="font-display text-4xl font-semibold">{value}</dd>
            </div>)}
          </dl>
          <p className="mt-3 text-sm">{m.room.reveal.reactions[outcome.local.reaction]}</p>
        </section> : null}
        <section className="reveal-panel reveal-verdict flex flex-col items-center justify-center gap-4 text-center" aria-label={m.room.reveal.verdict}>
          <Stamp className="reveal-final-stamp max-w-full break-words py-2 text-3xl sm:text-4xl">{m.room.reveal[outcome.title]}</Stamp>
          <p className="text-base">{m.room.reveal.explanations[outcome.title]}</p>
        </section>
        <section className="reveal-panel reveal-defeated" aria-labelledby="reveal-defeated">
          <h2 id="reveal-defeated" className="text-xl font-semibold">{m.room.reveal.others}</h2>
          {outcome.others.length ? <>
            <ul className="reveal-portraits mt-3">
              {outcome.others.map(({ result, image }) => <li key={result.id} className="reveal-polaroid min-w-0 text-center">
                <span className="absolute left-0 top-0 bg-paper px-1 font-mono text-sm">{ordinal(result.rank, locale, m.race.ordinals)}</span>
                <div className="flex h-24 items-end justify-center sm:h-32">
                  {image ? <Image src={image} alt="" width={512} height={512} className="h-full w-full object-contain object-bottom" />
                    : <span className="mb-4 text-ink"><Avatar name={result.name} image={result.image} /></span>}
                </div>
                <p className="break-words text-sm font-semibold">{result.id === outcome.winner?.id ? m.room.reveal.winner : displayName(result)}</p>
              </li>)}
            </ul>
            {outcome.remainingOthers ? <p className="mt-2 text-right font-semibold">{format(m.room.reveal.more, { count: integer.format(outcome.remainingOthers) })}</p> : null}
          </> : <p className="mt-3 text-sm">{m.room.reveal.noOthers}</p>}
        </section>
      </div>
    </section> : null}
    {step === "rapport" ? <>
      {room.participants.some((participant) => participant.id === selfId && !participant.isSpectator)
        && room.results && !room.results.some((racer) => racer.id === selfId) ? <Banner>{m.room.arrivedAfterCase}</Banner> : null}
      {results ? <>
      <PaperCard tilt={0} className="investigation-report flex flex-col gap-6 sm:p-6">
      <RaceReport results={results} selfId={selfId}
        caseNumber={room.code}
        botIcons={Object.fromEntries([...characters].map(([id, bot]) => [id, characterImage(botImageId(bot), "icone")]))}
        botCamps={Object.fromEntries([...characters].map(([id, bot]) => [id, bot.camp]))} />
      </PaperCard>
      <RacePermalink results={results} selfId={selfId} canOpen={room.participants.some((p) => p.id === selfId && !p.isGuest)} />
      </> : null}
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
    <div className="grid grid-cols-2 gap-3">
      {previous ? <span className="relative min-w-0">
        <Button variant="secondary" className="h-full w-full pl-9" aria-label={format(m.room.revealSteps.previousTo, { step: m.room.revealSteps[previous] })} onClick={() => navigate(previous)}>{m.room.revealSteps[previous]}</Button>
        <ChevronLeft size={20} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cyan" />
      </span> : <span />}
      {next ? <span className="relative min-w-0">
        <Button variant={isHost ? "secondary" : "primary"} className="h-full w-full pr-9" aria-label={format(m.room.revealSteps.nextTo, { step: m.room.revealSteps[next] })} onClick={() => navigate(next)}>{m.room.revealSteps[next]}</Button>
        <ChevronRight size={20} aria-hidden="true" className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${isHost ? "text-cyan" : "text-night"}`} />
      </span> : null}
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
