"use client";

import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Bot, Flag } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import type { BonusGrant } from "@/lib/race/bonus";
import type { RaceSnapshot } from "@/lib/race/engine";
import { botCharacters, botImageId, characterImage } from "@/lib/bots/characters";
import type { RoomBot } from "@/lib/rooms/types";
import { botDisplayName } from "./room-scene-parts";
import { mountTrackCanvas } from "./track-canvas";

export type TrackBonus = { id: number; grant: BonusGrant };
type Racer = RaceSnapshot["racers"][number];

export function createRaceStore() {
  let snapshot: RaceSnapshot | null = null;
  let viewSnapshot: RaceSnapshot | null = null;
  const subscribers = new Set<() => void>();
  return {
    getSnapshot: () => snapshot,
    getViewSnapshot: () => viewSnapshot,
    subscribe: (subscriber: () => void) => {
      subscribers.add(subscriber);
      return () => { subscribers.delete(subscriber); };
    },
    setSnapshot: (next: RaceSnapshot | null) => {
      snapshot = next;
      const previousRacers = viewSnapshot?.racers;
      // React ne suit que l'identité et le statut ; les valeurs en course sont échantillonnées.
      if (!next || !previousRacers || next.racers.length !== previousRacers.length
        || next.racers.some((racer, index) => {
          const previous = previousRacers[index];
          return racer.id !== previous.id || racer.name !== previous.name || racer.image !== previous.image
            || racer.isBot !== previous.isBot || racer.status !== previous.status
            || (racer.status !== "racing" && (racer.progress !== previous.progress || racer.mpm !== previous.mpm));
        })) viewSnapshot = next;
      for (const subscriber of subscribers) subscriber();
    },
  };
}

type RaceStore = ReturnType<typeof createRaceStore>;

export const RaceTrack = memo(function RaceTrack({ store, racers: results, selfId, bonuses, bots, isSpectator = false }: { store: RaceStore; racers?: Racer[]; selfId: string; bonuses: TrackBonus[]; bots?: RoomBot[]; isSpectator?: boolean }) {
  const { locale, m } = useI18n();
  const botKey = JSON.stringify((bots ?? []).map(({ id, level }) => ({ id, level, name: id })));
  const characters = useMemo(() => botCharacters(JSON.parse(botKey) as RoomBot[]), [botKey]);
  const levels = useMemo(() => new Map(bots?.map((bot) => [bot.id, bot.level])), [bots]);
  const snapshot = useSyncExternalStore(store.subscribe, store.getViewSnapshot, store.getViewSnapshot);
  const racers = results ?? snapshot?.racers ?? [];
  const racerIds = JSON.stringify(racers.map((racer) => [racer.id, racer.name, racer.image]));
  const track = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [sample, setSample] = useState(() => new Map((store.getSnapshot()?.racers ?? racers).map((racer) => [racer.id, racer])));
  const bonusesById = useMemo(() => {
    const byId = new Map<string, TrackBonus>();
    for (const bonus of bonuses) {
      byId.set(bonus.grant.playerId, bonus);
      if (bonus.grant.targetId) byId.set(bonus.grant.targetId, bonus);
    }
    return byId;
  }, [bonuses]);
  const running = racers.some((racer) => racer.status === "racing");
  useEffect(() => {
    if (!running) return;
    // Le texte est échantillonné à 2 Hz ; les marqueurs suivent chaque race:state.
    const timer = setInterval(() => setSample(new Map(store.getSnapshot()?.racers.map((racer) => [racer.id, racer]))), 500);
    return () => clearInterval(timer);
  }, [running, store]);
  useEffect(() => {
    if (track.current && canvas.current) return mountTrackCanvas(track.current, canvas.current, store, results);
  }, [store, results, racerIds, characters, selfId, locale]);
  return <section id="race-track" tabIndex={-1} aria-label={m.race.track} data-spectator={isSpectator} className="race-track flex min-w-0 flex-col gap-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-2xl font-semibold">{m.race.track}</h2>
      <p className="flex items-center gap-2 text-sm text-mist"><Flag size={16} aria-hidden="true" />{m.race.finishLine}</p>
    </div>
    <div ref={track} className="relative">
      <ul className="flex flex-col gap-2">
        {racers.map((racer) => {
          const sampled = racer.status === "racing" ? sample.get(racer.id) ?? racer : racer;
          const character = characters.get(racer.id);
          return <RacerRow key={racer.id} racer={{ ...racer, mpm: sampled.mpm, progress: sampled.progress,
            name: character ? botDisplayName(m, character, locale) : racer.name,
            image: character ? characterImage(botImageId(character), "icone") : racer.image }} isSelf={racer.id === selfId}
            camp={character?.camp ?? "agence"} level={levels.get(racer.id)}
            bonus={bonusesById.get(racer.id)} />;
        })}
      </ul>
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full text-ink" />
    </div>
  </section>;
});

const RacerRow = memo(function RacerRow({ racer, isSelf, bonus, camp, level }: { racer: Racer; isSelf: boolean; bonus?: TrackBonus; camp: "agence" | "cercle"; level?: RoomBot["level"] }) {
  const { locale, m } = useI18n();
  const percentFormat = useMemo(() => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }), [locale]);
  const number = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }), [locale]);
  const percent = Math.max(0, Math.min(1, racer.progress));
  return <li data-camp={camp} data-self={isSelf} className={`race-row flex min-w-0 flex-col gap-2 rounded-xl border bg-night p-3 ${isSelf ? "border-cyan" : "border-line"}`}>
    <div className="race-row-details grid items-center gap-2 tabular-nums">
      <div className="race-identity flex min-w-0 items-center gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold" title={racer.name}>{racer.name}</p>
          <p className="text-sm text-mist">{m.characters.camps[camp]}{level ? <span className="ml-2 border-l border-line pl-2">{m.room.botLevels[level]}</span> : null}</p>
        </div>
        {isSelf ? <span className="shrink-0 text-sm text-mist">{m.race.you}</span> : null}
        {racer.isBot ? <span className="flex shrink-0 items-center gap-1 text-sm text-mist"><Bot size={16} aria-hidden="true" />{m.room.bot}</span> : null}
      </div>
      <span className="whitespace-nowrap">{percentFormat.format(percent)}</span>
      <span className="whitespace-nowrap">{number.format(racer.mpm)} {m.race.mpm}</span>
      <span className="race-status whitespace-nowrap">{m.race.statuses[racer.status]}</span>
      {bonus ? <BonusBadge key={bonus.id} grant={bonus.grant} triggered={bonus.grant.playerId === racer.id && bonus.grant.targetId !== racer.id} /> : null}
    </div>
    <div data-racer-id={racer.id} data-racer-image={racer.image ?? undefined} data-initial={racer.name.charAt(0).toLocaleUpperCase(locale)} data-self={isSelf} className="race-lane" aria-hidden="true" />
  </li>;
}, (previous, next) => previous.isSelf === next.isSelf && previous.bonus === next.bonus && previous.camp === next.camp && previous.level === next.level
  && previous.racer.name === next.racer.name && previous.racer.image === next.racer.image
  && previous.racer.isBot === next.racer.isBot && previous.racer.progress === next.racer.progress
  && Math.round(previous.racer.mpm) === Math.round(next.racer.mpm) && previous.racer.status === next.racer.status);

function BonusBadge({ grant, triggered }: { grant: BonusGrant; triggered: boolean }) {
  const { m } = useI18n();
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 4000);
    return () => clearTimeout(timer);
  }, []);
  return visible ? <span className="col-span-full rounded border border-cyan px-2 text-sm text-cyan">{triggered ? format(m.race.triggeredBonus, { bonus: m.race.bonuses[grant.type] }) : m.race.bonuses[grant.type]}</span> : null;
}
