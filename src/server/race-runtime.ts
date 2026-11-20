import { createBotRunner } from "@/lib/bots/engine";
import type { BotLevel } from "@/lib/bots/levels";
import {
  abandon, abandonInactive, advanceBot, applyKeys, createRaceState, isOver, raceSelf, raceSnapshot, replayBots, sampleSeries, timeoutRemaining,
  type BotPlayback, type KeysResult, type RaceSelf,
} from "@/lib/race/engine";
import { activeRaces, type ActiveRace } from "@/lib/rooms/race-memory";
import { finishRace } from "@/lib/rooms/service";
import { persistRace } from "@/lib/race/persist";
import type { RoomStore } from "@/lib/rooms/store";
import type { Room } from "@/lib/rooms/types";
import type { ServerToClientEvents } from "@/lib/rooms/events";

export type RaceTransport = {
  room(...args: { [E in "race:state" | "race:bonus" | "race:results"]: [code: string, event: E, payload: Parameters<ServerToClientEvents[E]>[0]] }["race:state" | "race:bonus" | "race:results"]): void;
  self(code: string, id: string, payload: RaceSelf): void;
};
const TRANSPORT_KEY = Symbol.for("typing-race.race-transport");
type TransportGlobal = typeof globalThis & { [TRANSPORT_KEY]?: RaceTransport };
const RESULT_RETRY_DELAYS_MS = [2000, 4000, 8000, 16_000] as const;
export function setRaceTransport(transport: RaceTransport): void {
  (globalThis as TransportGlobal)[TRANSPORT_KEY] = transport;
}
const transport = () => (globalThis as TransportGlobal)[TRANSPORT_KEY];

function botSeed(seed: number, id: string): number {
  for (let i = 0; i < id.length; i++) seed = Math.imul(seed ^ id.charCodeAt(i), 16777619);
  return seed >>> 0;
}

export function startRaceRuntime(store: RoomStore, room: Room, race: ActiveRace, publish: (code: string) => Promise<void>): void {
  if (race.runtime || activeRaces.get(room.code) !== race) return;
  const state = race.state = createRaceState(room, race.text, race.startsAt, race.seed ?? 0);
  race.sessions = new Map(room.participants.filter((p) => !p.isSpectator).map((p) => [
    p.key, { id: p.id, inputTimes: [], sequence: -1 },
  ]));
  let stopped = false;
  let finishing = false;
  let dirty = true;
  let lastSnapshot = "";
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const bots: BotPlayback[] = [];
  const limitAt = state.config.timeLimitSec === null ? Infinity : state.startsAt + state.config.timeLimitSec * 1000;
  const current = () => !stopped && activeRaces.get(room.code) === race;

  function sendSelf(id: string) {
    const self = raceSelf(state, id);
    if (self) transport()?.self(room.code, id, self);
  }
  function publishResults() {
    if (activeRaces.get(room.code) !== race || !race.results) return;
    transport()?.room(room.code, "race:results", race.results);
    void publish(room.code).catch((error: unknown) => { console.error("> race publish", error); });
  }
  async function saveResults(attempt = 0): Promise<void> {
    try {
      const saved = await persistRace(room, race);
      if (saved && activeRaces.get(room.code) === race && race.results) {
        race.results = race.results.map((result, index) => ({
          ...result, raceId: saved.id, isPersonalBest: saved.personalBests[index],
        }));
        publishResults();
      }
    } catch (error: unknown) {
      const delay = RESULT_RETRY_DELAYS_MS[attempt];
      if (delay === undefined) { console.error("> race persist", error); return; }
      setTimeout(() => {
        void saveResults(attempt + 1);
      }, delay);
    }
  }
  function finish() {
    if (!current() || finishing) return;
    if (!state.racers.some((r) => !r.isBot && r.status === "racing")) {
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
      replayBots(state, bots);
    }
    if (!isOver(state)) return;
    finishing = true;
    void finishRace(store, room.code).then((result) => {
      if (!result.ok) finishing = false;
      if (result.ok) {
        publishResults();
        void saveResults();
      }
    }).catch((error: unknown) => { finishing = false; console.error("> race finish", error); });
  }
  function expire(): boolean {
    if (Date.now() < limitAt) return false;
    timeoutRemaining(state, limitAt);
    dirty = true;
    finish();
    return true;
  }
  function input(id: string, keys: string): KeysResult {
    if (!current() || finishing || expire()) return { ok: false, error: "raceNotRacing" };
    const result = applyKeys(state, id, keys, Date.now());
    if (result.ok) {
      dirty = true;
      for (const grant of result.bonuses) {
        transport()?.room(room.code, "race:bonus", grant);
        sendSelf(grant.targetId);
      }
      finish();
    }
    return result;
  }

  const broadcast = setInterval(() => {
    if (!current() || !dirty) return;
    const snapshot = raceSnapshot(state, Date.now());
    const serialized = JSON.stringify(snapshot.racers);
    if (serialized !== lastSnapshot) {
      transport()?.room(room.code, "race:state", snapshot);
      lastSnapshot = serialized;
    }
    dirty = false;
  }, 100);
  const sampling = setInterval(() => {
    if (!current() || finishing || expire()) return;
    abandonInactive(state, Date.now());
    sampleSeries(state, Date.now());
    dirty = true;
    finish();
  }, 1000);
  race.runtime = {
    input,
    abandon(id) {
      if (!current() || finishing || expire()) return false;
      const changed = abandon(state, id, Date.now());
      if (changed) { dirty = true; finish(); }
      return changed;
    },
    stop() {
      stopped = true;
      clearInterval(broadcast);
      clearInterval(sampling);
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
    },
  };
  for (const racer of state.racers) if (!racer.isBot) sendSelf(racer.id);
  for (const bot of room.bots) {
    const runner = createBotRunner({
      level: bot.level.toLowerCase() as BotLevel,
      seed: botSeed(state.seed, bot.id), errorMode: state.config.errorMode === "CORRECTION" ? "correction" : "libre",
    });
    const racer = state.racers.find((r) => r.id === bot.id)!;
    const next = runner.next(racer.text, racer.position);
    const playback: BotPlayback = { id: bot.id, runner, next, nextAt: state.startsAt + (next?.delayMs ?? 0) };
    bots.push(playback);
    const schedule = () => {
      if (!current() || finishing || racer.status !== "racing" || !playback.next) return;
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (!current() || finishing || expire()) return;
        const result = advanceBot(state, playback);
        if (result.ok) {
          dirty = true;
          for (const grant of result.bonuses) {
            transport()?.room(room.code, "race:bonus", grant);
            sendSelf(grant.targetId);
          }
          finish();
        }
        schedule();
      }, Math.max(0, Math.ceil(playback.nextAt - Date.now())));
      timers.add(timer);
    };
    schedule();
  }
  if (Number.isFinite(limitAt)) {
    const timer = setTimeout(() => {
      timers.delete(timer);
      if (!current()) return;
      timeoutRemaining(state, limitAt);
      dirty = true;
      finish();
    }, Math.max(0, limitAt - Date.now()));
    timers.add(timer);
  }
  finish();
}
