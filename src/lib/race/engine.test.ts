import { describe, expect, it } from "vitest";
import { defaultRaceConfig, type Room } from "@/lib/rooms/types";
import { createBotRunner } from "@/lib/bots/engine";
import {
  abandon, abandonInactive, applyKeys, createRaceState, finalResults, INACTIVITY_LIMIT_MS, isOver, racerProgress, raceSnapshot, replayBots,
  sampleSeries, timeoutRemaining, type BotPlayback, type RaceState,
} from "./engine";
import { FOG_DURATION_MS } from "./bonus";

const room: Room = {
  code: "ABCDEF", status: "EN_COURSE", hostKey: "secret", createdAt: new Date(0),
  capacity: 8, visibility: "PUBLIQUE", invites: [], bannedKeys: [],
  participants: [{ id: "human", key: "secret", displayName: "Human", image: null, isGuest: false, isSpectator: false, joinedAt: new Date(0) }],
  bots: [{ id: "bot", name: "Bot", level: "EXPERT" }],
  config: { ...defaultRaceConfig, bonusesEnabled: false },
};
const create = (text = "abc", config = {}, seed = 0) => createRaceState({ ...room, config: { ...room.config, ...config } }, text, 1000, seed);

function typeUntil(state: RaceState, id: string, position: number) {
  const racer = state.racers.find((r) => r.id === id)!;
  while (racer.position < Math.min(position, racer.text.length)) {
    const result = applyKeys(state, id, racer.text.slice(racer.position, Math.min(position, racer.position + 20)), 61_000);
    expect(result.ok).toBe(true);
  }
}

describe("frappes validées par le moteur", () => {
  it("en correction, compte chaque erreur sans avancer et retient la touche attendue", () => {
    const state = create();
    expect(applyKeys(state, "human", "axc", 2000)).toMatchObject({ ok: true, position: 1, errors: 2 });
    expect(state.racers[0]).toMatchObject({ totalKeystrokes: 3, correctKeystrokes: 1, missedKeys: { b: 2 } });
  });
  it("en libre, avance aussi sur une faute et termine", () => {
    const state = create("abc", { errorMode: "LIBRE" });
    expect(applyKeys(state, "bot", "axc", 3000)).toMatchObject({ ok: true, position: 3, errors: 1 });
    expect(state.racers[1]).toMatchObject({ status: "finished", finishMs: 2000, totalKeystrokes: 3, correctKeystrokes: 2, missedKeys: { b: 1 } });
  });
  it("utilise les unités UTF-16 même pour une paire de substituts", () => {
    const state = create("😀a");
    applyKeys(state, "human", "😀", 2000);
    expect(state.racers[0].position).toBe(2);
    applyKeys(state, "human", "a", 2000);
    expect(state.racers[0].status).toBe("finished");
  });
  it("rejette avant le départ, un inconnu et un coureur arrivé", () => {
    const state = create();
    expect(applyKeys(state, "human", "a", 999)).toEqual({ ok: false, error: "raceNotStarted" });
    expect(applyKeys(state, "unknown", "a", 2000)).toEqual({ ok: false, error: "raceNotRacing" });
    applyKeys(state, "human", "abc", 2000);
    expect(applyKeys(state, "human", "a", 2001)).toEqual({ ok: false, error: "raceNotRacing" });
  });
  it("rejette plus de 20 caractères sans aucune mutation", () => {
    const state = create("a".repeat(100));
    const before = structuredClone(state);
    expect(applyKeys(state, "human", "a".repeat(21), 2000)).toEqual({ ok: false, error: "raceInputInvalid" });
    expect(state).toEqual(before);
  });
  it("rejette atomiquement une vitesse invraisemblable", () => {
    const state = create("a".repeat(100));
    applyKeys(state, "human", "a".repeat(20), 1001);
    const before = structuredClone(state);
    expect(applyKeys(state, "human", "xaa", 1002)).toEqual({ ok: false, error: "raceImplausible" });
    expect(state).toEqual(before);
  });
  it("exclut les spectateurs", () => {
    const state = createRaceState({ ...room, participants: room.participants.map((p) => ({ ...p, isSpectator: true })) }, "abc", 0, 0);
    expect(state.racers.map((r) => r.id)).toEqual(["bot"]);
  });
});

describe("fin et statistiques", () => {
  it("publie le temps des arrivés dans le snapshot", () => {
    const state = create();
    applyKeys(state, "human", "abc", 3000.25);
    expect(state.racers[0].elapsedMs).toBe(2001);
    expect(raceSnapshot(state, 4000).racers).toEqual([
      expect.objectContaining({ id: "human", status: "finished", finishMs: 2000.25 }),
      expect.objectContaining({ id: "bot", status: "racing", finishMs: undefined }),
    ]);
  });
  it("fige la progression et les métriques à l'abandon", () => {
    const state = create("abcdefghij");
    applyKeys(state, "human", "abc", 2000);
    expect(abandon(state, "human", 3000)).toBe(true);
    const racer = state.racers[0];
    racer.text += " more words";
    expect(racerProgress(racer)).toBe(0.3);
    expect(abandon(state, "human", 4000)).toBe(false);
    timeoutRemaining(state, 5000);
    expect(finalResults(state).find((r) => r.id === "human")).toMatchObject({ status: "abandoned", progress: 0.3, elapsedMs: 2000, netMpm: 18 });
    expect(isOver(state)).toBe(true);
  });
  it("classe les arrivés avant les timeout puis les abandons avec les statistiques", () => {
    const state = create("abc", { timeLimitSec: 30 });
    state.racers.push({ ...state.racers[1], id: "third" });
    applyKeys(state, "human", "xbc", 2000);
    applyKeys(state, "human", "abc", 3000);
    applyKeys(state, "bot", "a", 4000);
    applyKeys(state, "third", "ab", 4000);
    abandon(state, "third", 5000);
    expect(isOver(state)).toBe(false);
    timeoutRemaining(state);
    const results = finalResults(state);
    expect(results.map((r) => [r.id, r.status, r.rank])).toEqual([
      ["human", "finished", 1], ["bot", "timeout", 2], ["third", "abandoned", 3],
    ]);
    expect(results[0]).toMatchObject({ netMpm: 18, grossMpm: 36, accuracy: 50, errors: 3, finishMs: 2000, missedKeys: { a: 3 } });
    expect(results[1].elapsedMs).toBe(30_000);
    expect(JSON.stringify(results)).not.toContain("secret");
  });
  it("échantillonne au plus une fois par seconde et seulement les actifs", () => {
    const state = create("abcdef");
    applyKeys(state, "human", "a", 1500);
    sampleSeries(state, 1999);
    sampleSeries(state, 2000);
    sampleSeries(state, 2500);
    abandon(state, "human", 2600);
    sampleSeries(state, 3000);
    expect(state.racers[0].series).toEqual([{ t: 1000, mpm: 12 }]);
    expect(state.racers[1].series.map((p) => p.t)).toEqual([1000, 2000]);
  });
});

describe("inactivité humaine", () => {
  it("attend 60 secondes depuis le départ, puis abandonne seulement l'humain", () => {
    const state = create();
    expect(abandonInactive(state, state.startsAt + 59_000)).toEqual([]);
    expect(state.racers[0].status).toBe("racing");
    expect(abandonInactive(state, state.startsAt + INACTIVITY_LIMIT_MS)).toEqual(["human"]);
    expect(state.racers[0]).toMatchObject({ status: "abandoned", abandonedProgress: 0, elapsedMs: 60_000 });
    expect(state.racers[1].status).toBe("racing");
    expect(abandonInactive(state, state.startsAt + 120_000)).toEqual([]);
  });
  it("une frappe acceptée, même incorrecte, relance le compteur et fige la progression à l'abandon", () => {
    const state = create();
    applyKeys(state, "human", "a", 2000);
    expect(applyKeys(state, "human", "x", 60_000).ok).toBe(true);
    expect(abandonInactive(state, 119_999)).toEqual([]);
    expect(abandonInactive(state, 120_000)).toEqual(["human"]);
    expect(state.racers[0]).toMatchObject({ status: "abandoned", position: 1, abandonedProgress: 1 / 3 });
    expect(applyKeys(state, "human", "b", 120_001).ok).toBe(false);
  });
  it("une frappe rejetée ne relance pas le compteur", () => {
    const state = create();
    expect(applyKeys(state, "human", "x".repeat(21), 60_000).ok).toBe(false);
    expect(abandonInactive(state, 61_000)).toEqual(["human"]);
  });
});

describe("arrivée virtuelle des bots", () => {
  const text = "a difficult investigation with clues and witnesses ".repeat(8);
  function setup(config = {}, seed = 0) {
    const state = create(text, { bonusesEnabled: true, ...config }, seed);
    state.racers.push({ ...structuredClone(state.racers[1]), id: "second", joinedAt: 1002 });
    const bots: BotPlayback[] = state.racers.filter((r) => r.isBot).map((r, index) => {
      const runner = createBotRunner({ level: index ? "noob" : "expert", seed: 42 + index, errorMode: "correction" });
      const next = runner.next(r.text, r.position);
      return { id: r.id, runner, next, nextAt: state.startsAt + next!.delayMs };
    });
    return { state, bots };
  }
  // Référence en temps réel : frappes et échantillons sont deux flux indépendants.
  function playUntil(state: RaceState, bots: BotPlayback[], until: number) {
    const limit = state.config.timeLimitSec === null ? Infinity : state.startsAt + state.config.timeLimitSec * 1000;
    while (!isOver(state)) {
      const bot = bots.filter((b) => b.next).sort((a, b) => a.nextAt - b.nextAt)[0];
      const sampleAt = state.startsAt + (state.lastSample + 1) * 1000;
      const at = Math.min(bot?.nextAt ?? Infinity, sampleAt, limit);
      if (at > until) return;
      if (at === limit) { timeoutRemaining(state, limit); return; }
      if (at === sampleAt) { sampleSeries(state, sampleAt); continue; }
      const racer = state.racers.find((r) => r.id === bot.id)!;
      const expected = racer.text[racer.position];
      expect(applyKeys(state, bot.id, bot.next!.correct ? expected : expected === "x" ? "y" : "x", at).ok).toBe(true);
      bot.next = racer.status === "racing" ? bot.runner.next(racer.text, racer.position) : null;
      if (bot.next) bot.nextAt += bot.next.delayMs;
    }
  }
  it.each([0, 1, 2, 13])("conserve classement, temps, bonus et séries après des frappes déjà jouées (graine %i)", (seed) => {
    const real = setup({}, seed);
    const virtual = setup({}, seed);
    for (const { state, bots } of [real, virtual]) {
      playUntil(state, bots, 3500);
      abandon(state, "human", 3500);
    }
    playUntil(real.state, real.bots, Infinity);
    replayBots(virtual.state, virtual.bots);
    expect(isOver(virtual.state)).toBe(true);
    expect(finalResults(virtual.state)).toEqual(finalResults(real.state));
    expect(virtual.state.racers.some((r) => r.bonuses.length > 0)).toBe(true);
  });
  it("respecte le temps maximal entre deux frappes virtuelles", () => {
    const real = setup({ timeLimitSec: 30 });
    const virtual = setup({ timeLimitSec: 30 });
    abandon(real.state, "human", 1000);
    abandon(virtual.state, "human", 1000);
    playUntil(real.state, real.bots, Infinity);
    replayBots(virtual.state, virtual.bots);
    expect(finalResults(virtual.state)).toEqual(finalResults(real.state));
    expect(virtual.state.racers.filter((r) => r.isBot).every((r) => r.status === "timeout" && r.elapsedMs === 30_000)).toBe(true);
    expect(virtual.state.now).toBe(31_000);
  });
  it("ne rejoue rien tant qu'un humain est encore en course", () => {
    const { state, bots } = setup();
    const before = structuredClone(state);
    replayBots(state, bots);
    expect(state).toEqual(before);
  });
});

describe("bonus sur les humains et les bots", () => {
  const text = Array.from({ length: 40 }, (_, i) => `word${i}`).join(" ");
  it.each(["human", "bot"])("applique les trois types de bonus quand %s mène", (leaderId) => {
    for (const [seed, type] of [[0, "plus3"], [1, "minus3"], [2, "fog"]] as const) {
      const state = create(text, { bonusesEnabled: true }, seed);
      const leader = state.racers.find((r) => r.id === leaderId)!;
      const lagger = state.racers.find((r) => r.id !== leaderId)!;
      typeUntil(state, leaderId, Math.ceil(text.length * 0.3));
      expect(lagger.bonuses).toHaveLength(1);
      expect(lagger.bonuses[0]).toMatchObject({ type, checkpoint: 0.25, playerId: lagger.id, atMs: 60_000 });
      if (type === "minus3") expect(lagger.text.split(" ")).toHaveLength(37);
      if (type === "plus3") {
        expect(leader.text.split(" ")).toHaveLength(43);
        expect(leader.text.startsWith(text)).toBe(true);
        expect(leader.text.slice(text.length).trim().split(" ").every((word) => text.split(" ").includes(word))).toBe(true);
      }
      if (type === "fog") expect(leader.fogUntil).toBe(61_000 + FOG_DURATION_MS);
    }
  });
  it("utilise chaque checkpoint une fois, au plus trois bonus par joueur, de manière déterministe", () => {
    const play = () => {
      const state = create(text, { bonusesEnabled: true }, 13);
      typeUntil(state, "human", 10_000);
      return state;
    };
    const first = play();
    expect(first.racers[1].bonuses).toHaveLength(3);
    expect(first.usedCheckpoints).toEqual([0.25, 0.5, 0.75]);
    expect(play()).toEqual(first);
  });
  it("ne distribue rien si les bonus sont désactivés", () => {
    const state = create(text);
    typeUntil(state, "human", text.length);
    expect(state.racers.every((r) => r.bonuses.length === 0 && r.text === text)).toBe(true);
  });
});
