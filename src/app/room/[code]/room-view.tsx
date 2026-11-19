"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { io, type Socket } from "socket.io-client";
import { Avatar } from "@/components/avatar";
import { RaceResults } from "@/components/race-results";
import { useFeedback } from "@/components/effects";
import { DecodedCode, useEffectsEnabled } from "@/components/motion-effects";
import { buttonClass, inputClass, primaryButtonClass } from "@/components/form-field";
import { useI18n } from "@/i18n/client";
import { errorText, format } from "@/i18n/format";
import type { ErrorCode } from "@/i18n/messages";
import { leaveRoomAction } from "@/lib/rooms/actions";
import type { ClientToServerEvents, ServerToClientEvents } from "@/lib/rooms/events";
import type { CreatedInvite, PublicInvite, PublicParticipant, PublicRoom } from "@/lib/rooms/types";
import type { HostCommand } from "@/lib/rooms/schemas";
import { launchError } from "@/lib/rooms/state-machine";
import type { RaceSelf } from "@/lib/race/engine";
import { AddBotForm, RaceCountdown, RoomConfiguration } from "./room-configuration";
import { createRaceStore, RaceTrack, type TrackBonus } from "./race-track";
import { TypingZone } from "./typing-zone";

type ConnectionState = "connecting" | "live" | "reconnecting";

export function RoomView({ initialRoom, selfId }: { initialRoom: PublicRoom; selfId: string }) {
  const { locale, m } = useI18n();
  const router = useRouter();
  const [room, setRoom] = useState<PublicRoom | null>(initialRoom);
  const [connection, setConnection] = useState<ConnectionState>("connecting");
  const [error, setError] = useState<ErrorCode | null>(null);
  const [actionError, setActionError] = useState<ErrorCode | null>(null);
  const [pending, setPending] = useState(false);
  const [invites, setInvites] = useState<PublicInvite[]>([]);
  const [createdInvites, setCreatedInvites] = useState<CreatedInvite[]>([]);
  const [raceSelf, setRaceSelf] = useState<RaceSelf | null>(null);
  const [raceStore] = useState(createRaceStore);
  const snapshot = useSyncExternalStore(raceStore.subscribe, raceStore.getViewSnapshot, raceStore.getViewSnapshot);
  const [bonuses, setBonuses] = useState<TrackBonus[]>([]);
  const [clockOffset, setClockOffset] = useState(0);
  const [raceConnection, setRaceConnection] = useState<{ socket: Socket<ServerToClientEvents, ClientToServerEvents>; revision: number } | null>(null);
  const socketRef = useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null);
  const raceStartsAt = useRef(initialRoom.race?.startsAt ?? 0);
  const number = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }), [locale]);
  const code = initialRoom.code;
  const { play } = useFeedback();
  const participantCount = useRef(initialRoom.participants.length);
  // Départ volontaire : la redirection vient de l'action, pas de l'avis « plus dans la salle ».
  const leaving = useRef(false);

  useEffect(() => {
    document.documentElement.classList.toggle("race-active", room?.status === "EN_COURSE");
    return () => document.documentElement.classList.remove("race-active");
  }, [room?.status]);

  useEffect(() => {
    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io();
    socketRef.current = socket;
    function refreshInvites(update: PublicRoom) {
      if (!update.participants.some((p) => p.id === selfId && p.isHost)) return;
      socket.emit("room:command", { code, command: { type: "listInvites" } }, (response) => {
        if (response.ok && response.invites) setInvites(response.invites);
      });
    }

    // À chaque (re)connexion, on se réabonne à la salle : la place est conservée côté serveur.
    socket.on("connect", () => {
      socket.emit("room:watch", { code }, (response) => {
        if (response.ok) {
          setRoom(response.room);
          setError(null);
          setConnection("live");
          setRaceSelf(response.self ?? null);
          raceStore.setSnapshot(response.raceSnapshot ?? null);
          raceStartsAt.current = response.room.race?.startsAt ?? 0;
          setClockOffset(response.room.serverNow - Date.now());
          setRaceConnection((previous) => ({ socket, revision: (previous?.revision ?? 0) + 1 }));
          refreshInvites(response.room);
        } else {
          setError(response.error);
        }
      });
    });
    socket.on("disconnect", () => setConnection("reconnecting"));
    socket.on("connect_error", () => setConnection("reconnecting"));
    socket.on("race:self", setRaceSelf);
    // L'horloge est synchronisée au room:watch, sans invalider TypingZone à 10 Hz.
    socket.on("race:state", raceStore.setSnapshot);
    socket.on("race:bonus", (grant) => setBonuses((previous) => [...previous, { id: (previous.at(-1)?.id ?? 0) + 1, grant }]));
    socket.on("race:results", (results) => setRoom((previous) => previous ? { ...previous, status: "RESULTATS", results } : previous));
    socket.on("room:removed", (reason) => { if (!leaving.current) router.replace(`/?notice=${reason}`); });
    socket.on("room:update", (update) => {
      // Son discret quand un joueur arrive (si le son est activé).
      const count = update?.participants.length ?? 0;
      if (count > participantCount.current) play("join");
      participantCount.current = count;
      setRoom(update);
      if (update?.race) raceStartsAt.current = update.race.startsAt;
      // Une mise à jour antérieure au départ peut suivre race:self.
      if (update?.status === "EN_ATTENTE" && raceStartsAt.current > 0 && update.serverNow >= raceStartsAt.current) {
        setRaceSelf(null);
        raceStore.setSnapshot(null);
        setBonuses([]);
      }
      if (update) refreshInvites(update);
      if (update && !update.participants.some((p) => p.id === selfId)) setError("noLongerInRoom");
    });

    return () => {
      socketRef.current = null;
      socket.disconnect();
    };
  }, [code, selfId, play, router, raceStore]);

  function command(command: HostCommand) {
    const socket = socketRef.current;
    if (!socket?.connected) return setActionError("serverError");
    setPending(true);
    setActionError(null);
    socket.timeout(10000).emit("room:command", { code, command }, (error, response) => {
      setPending(false);
      if (error || !response) setActionError("serverError");
      else if (!response.ok) setActionError(response.error);
      else if (response.createdInvites) {
        const created = response.createdInvites;
        setCreatedInvites((previous) => [...previous, ...created]);
        setInvites((previous) => [...previous.filter((p) => !created.some((i) => i.id === p.id)), ...created]);
      }
    });
  }

  const racers = useMemo(() => room?.status === "RESULTATS" && room.results
    ? room.results.map((racer) => ({ ...racer, mpm: racer.netMpm }))
    : snapshot?.racers ?? [], [room?.status, room?.results, snapshot]);

  if (error || !room) {
    return (
      <>
        <h1 className="text-2xl font-semibold">{format(m.room.title, { code })}</h1>
        <p role="alert">{errorText(m, error ?? "roomClosed")}</p>
        <Link href="/" className="underline">
          {m.room.backHome}
        </Link>
      </>
    );
  }

  const isHost = room.participants.some((p) => p.id === selfId && p.isHost);
  const waiting = room.status === "EN_ATTENTE";
  const showingResults = room.status === "RESULTATS";
  const canConfigure = waiting || showingResults;
  const commandsDisabled = pending || connection !== "live";
  const startError = launchError(room);
  const selfRacer = racers.find((racer) => racer.id === selfId);
  const isSpectator = room.participants.some((p) => p.id === selfId && p.isSpectator);
  const phase = room.status === "DECOMPTE" ? m.room.countdown : m.race.statuses.racing;

  const closeButton = isHost ? <button type="button" className={buttonClass} disabled={commandsDisabled} onClick={() => command({ type: "close" })}>{m.room.close}</button> : null;

  const participantTitle = format(m.room.participants, { count: number.format(room.participants.length) });
  const participants = (
    <ul className="flex flex-col gap-2">
      <AnimatePresence initial={false}>
        {room.participants.map((p) => (
          <ParticipantRow key={p.id} participant={p} isSelf={p.id === selfId} kick={isHost && p.id !== selfId ? () => command({ type: "kick", id: p.id }) : undefined} disabled={commandsDisabled} />
        ))}
      </AnimatePresence>
    </ul>
  );

  return (
    <>
      {canConfigure ? <div className="rounded-2xl border border-line bg-card">
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-sm text-mist">{m.room.codeLabel}</h1>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <DecodedCode code={room.code} className="font-mono text-3xl font-semibold tracking-[0.2em] sm:text-4xl sm:tracking-[0.3em]" />
              <CopyButton text={room.code} />
            </div>
            <p className="text-sm text-mist">{room.visibility === "PRIVEE" ? m.room.privateHint : m.room.shareHint}</p>
          </div>
          {waiting ? <div className="flex flex-col gap-2 sm:w-64 sm:shrink-0">
            {isHost ? <>
              <button type="button" className={`${primaryButtonClass} min-h-11`} disabled={!!startError || commandsDisabled}
                aria-describedby={startError ? "start-reason" : undefined} onClick={() => command({ type: "start" })}>{m.room.start}</button>
              {startError ? <p id="start-reason" role="status" className="text-sm text-mist">{errorText(m, startError)}</p> : null}
            </> : <p className="text-sm font-medium text-cyan">{m.room.waitingForHost}</p>}
          </div> : null}
        </div>
        {isHost ? <details className="group border-t border-line">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 font-medium">
            {m.room.invitePlayers}<ChevronDown size={16} className="group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="flex flex-col gap-3 border-t border-line p-4">
            <p className="text-sm text-mist">{m.room.inviteOnce}</p>
            <form onSubmit={(event) => {
              event.preventDefault();
              command({ type: "createInvites", count: Number(new FormData(event.currentTarget).get("count")) });
            }} className="flex flex-col gap-2">
              <label className="flex flex-wrap items-center gap-2">{m.room.inviteCount}<input name="count" type="number" min={1} max={30} required defaultValue={1} className={inputClass} /></label>
              <button className={buttonClass} disabled={pending || connection !== "live"}>{m.room.generateInvites}</button>
            </form>
            <ul className="flex flex-col gap-2">
              {invites.map((invite, index) => {
                const created = createdInvites.find((i) => i.id === invite.id);
                return <li key={invite.id} className="flex flex-wrap items-center gap-2 rounded border border-line p-2">
                  <span>{format(m.room.inviteNumber, { number: number.format(index + 1) })}</span>
                  <span>{invite.revoked ? m.room.inviteRevoked : invite.used ? format(m.room.inviteUsed, { name: invite.usedByName ?? "" }) : m.room.inviteUnused}</span>
                  {created && !invite.revoked ? <CopyButton text={`${window.location.origin}/invite/${created.token}`} /> : null}
                </li>;
              })}
            </ul>
          </div>
        </details> : null}
      </div> : <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line pb-3">
        <h1 className="text-lg font-medium sm:text-xl">{phase}</h1>
        <p className="font-mono text-sm text-mist">{format(m.room.title, { code })}</p>
      </header>}

      {connection !== "live" || canConfigure ? <p aria-live="polite" className="self-start rounded-full border border-line bg-night px-3 py-1 text-sm text-mist">{m.room[connection]}</p> : null}
      {actionError ? <p role="alert" className="text-alert">{errorText(m, actionError)}</p> : null}

      {room.status === "DECOMPTE" && room.race ? <div className="grid min-h-48 place-items-center rounded-2xl border border-line bg-card">
        <RaceCountdown key={room.race.startsAt} startsAt={room.race.startsAt} serverNow={room.serverNow} />
      </div> : null}
      {room.status === "EN_COURSE" && room.race ? <>
        <div className="flex flex-col gap-3">
          {!isSpectator && selfRacer && selfRacer.status !== "racing" ? <section aria-label={m.race.provisional} className="rounded border border-line bg-card p-4">
            <h2 className="text-lg font-medium">{m.race.provisional}</h2>
            <p>{m.race.statuses[selfRacer.status]}</p>
            <p>{m.race.netMpm}: {number.format(selfRacer.mpm)}</p>
          </section> : !isSpectator && raceSelf && raceConnection ? <TypingZone
            key={`${room.race.startsAt}:${raceConnection.revision}`} self={raceSelf} selfId={selfId} code={code}
            startsAt={room.race.startsAt} clockOffset={clockOffset} errorMode={room.config.errorMode}
            socket={raceConnection.socket} connected={connection === "live"} /> : null}
        </div>
        <RaceTrack store={raceStore} selfId={selfId} bonuses={bonuses} />
      </> : null}
      {showingResults && room.results ? <RaceResults results={room.results} selfId={selfId}
        canOpen={room.participants.some((p) => p.id === selfId && !p.isGuest)}
        actions={<>
          {isHost ? <button type="button" className={`${primaryButtonClass} min-h-11`} disabled={commandsDisabled}
            onClick={() => command({ type: "reset" })}>{m.room.newRace}</button> : null}
          <form action={leaveRoomAction} onSubmit={() => { leaving.current = true; }}>
            <input type="hidden" name="code" value={room.code} />
            <button type="submit" className={`${buttonClass} min-h-11`}>{m.room.backHome}</button>
          </form>
        </>} /> : null}

      {canConfigure ? <div className="grid items-start gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
        <section className="flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-night p-4 sm:p-5" aria-labelledby="participants-title">
          <h2 id="participants-title" className="text-lg font-medium">
            {participantTitle}
          </h2>
          {participants}
          {room.bots.length > 0 ? <ul className="flex flex-col gap-2">
            {room.bots.map((bot) => (
              <li key={bot.id} className="flex flex-wrap items-center gap-3 rounded border border-line bg-card px-3 py-2">
                <span>{bot.name}</span>
                <span className="rounded border border-cyan px-2 text-sm text-cyan">{m.room.bot}</span>
                <span>{m.room.botLevels[bot.level]}</span>
                {isHost ? <button className={buttonClass} disabled={commandsDisabled} onClick={() => command({ type: "removeBot", id: bot.id })}>{m.room.removeBot}</button> : null}
              </li>
            ))}
          </ul> : null}
          {isHost ? <AddBotForm disabled={commandsDisabled} command={command} /> : null}
        </section>
        <RoomConfiguration room={room} isHost={isHost} editable={isHost && !commandsDisabled} command={command} />
      </div> : <details className="group rounded-lg border border-line bg-night">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 font-medium">
          {participantTitle}<ChevronDown size={16} className="group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="border-t border-line p-4">{participants}</div>
      </details>}
      <div className="flex flex-wrap gap-3">
        {!showingResults || !room.results ? <form action={leaveRoomAction} onSubmit={() => { leaving.current = true; }} className="flex flex-wrap gap-3">
          <input type="hidden" name="code" value={room.code} />
          <button type="submit" className={buttonClass}>
            {m.room.leave}
          </button>
        </form> : null}
        {closeButton}
      </div>
    </>
  );
}

function ParticipantRow({ participant: p, isSelf, kick, disabled }: { participant: PublicParticipant; isSelf: boolean; kick?: () => void; disabled: boolean }) {
  const { m } = useI18n();
  const animated = useEffectsEnabled();
  // Chaque joueur dans une carte ; l'hôte est mis en valeur par une bordure neon.
  return (
    <motion.li
      layout={animated}
      initial={animated ? { opacity: 0, x: -24 } : false}
      animate={{ opacity: 1, x: 0 }}
      exit={animated ? { opacity: 0, transition: { duration: 0.3 } } : { opacity: 0, transition: { duration: 0 } }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className={`participant-card flex min-w-0 flex-wrap items-center gap-3 rounded-lg border-2 bg-card px-3 py-2 ${p.isHost ? "border-neon" : "border-line"}`}
    >
      <Avatar name={p.displayName} image={p.image} />
      <span className="min-w-0 font-medium break-all">{p.displayName}</span>
      {isSelf ? <span className="text-sm text-ink/70">{m.room.you}</span> : null}
      {p.isGuest ? <span className="text-sm text-ink/70">{m.room.guest}</span> : null}
      {p.isSpectator ? <span className="text-sm text-ink/70">{m.room.spectator}</span> : null}
      {kick ? <button className={buttonClass} disabled={disabled} onClick={kick}>{m.room.kick}</button> : null}
      {p.isHost ? (
        <span className="ml-auto rounded border border-neon bg-neon px-2 py-0.5 text-xs font-semibold text-night">
          {m.room.host}
        </span>
      ) : null}
    </motion.li>
  );
}

function CopyButton({ text }: { text: string }) {
  const { m } = useI18n();
  const [copied, setCopied] = useState(false);
  const Icon = copied ? Check : Copy;
  return (
    <>
      <button
        type="button"
        className="icon-frame"
        aria-label={m.room.copy}
        title={m.room.copy}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            setCopied(false);
          }
        }}
      >
        <Icon size={18} aria-hidden="true" />
      </button>
      {/* Annonce « Copié ! » aux lecteurs d'écran, et affichée à côté de l'icône. */}
      <span className="text-sm text-ink" aria-live="polite">
        {copied ? m.room.copied : ""}
      </span>
    </>
  );
}
