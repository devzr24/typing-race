import { afterEach, describe, expect, it, vi } from "vitest";
import { botPosition, chaseClues, chaseOutcome, chaseStats, chaseTick, chaseType, createChase, createChaseBot } from "./chase-demo";

const TEXT = "Le Corbeau a laissé un indice sous la lampe du bureau.";

function type(state: ReturnType<typeof createChase>, keys: string, start = 1000, step = 200) {
  let current = state;
  let now = start;
  for (const key of keys) current = chaseType(current, key, (now += step)).state;
  return current;
}

afterEach(() => vi.restoreAllMocks());

describe("poursuite de démonstration", () => {
  it("une mauvaise lettre bloque la progression et compte une erreur", () => {
    const state = type(createChase(TEXT), "Lx");
    expect(state.prediction.position).toBe(1);
    expect(state.prediction.currentError).toBe(true);
    expect(state.prediction.errors).toBe(1);
    expect(chaseType(createChase(TEXT), "x", 1).event).toBe("wrong");
  });

  it("la bonne lettre corrige l'erreur et débloque la frappe", () => {
    const state = type(createChase(TEXT), "Lxe");
    expect(state.prediction.position).toBe(2);
    expect(state.prediction.currentError).toBe(false);
  });

  it("termine à la dernière lettre puis ignore les frappes suivantes", () => {
    const done = chaseType(type(createChase("Un test"), "Un tes"), "t", 5000);
    expect(done.event).toBe("finish");
    expect(done.state.finishedAt).toBe(5000);
    expect(chaseType(done.state, "a", 6000)).toEqual({ state: done.state, event: "ignored" });
  });

  it("signale les indices quand leur dernier caractère est tapé", () => {
    expect(chaseClues(TEXT)).toHaveLength(2);
    let state = createChase(TEXT);
    let events = 0;
    for (const [index, key] of [...TEXT].entries()) {
      const result = chaseType(state, key, 1000 + index);
      state = result.state;
      if (result.event === "clue") events++;
    }
    expect(events).toBe(2);
    expect(state.cluesFound).toBe(2);
  });

  it("calcule les MPM nets et la précision avec les règles de la course", () => {
    const state = type(createChase(TEXT), "Lxe Co", 0, 600);
    // 5 lettres justes sur 6 frappes ; la mesure part de la première frappe (600 ms) : 3 s.
    const stats = chaseStats(state, 3600);
    expect(stats.accuracy).toBe(83);
    expect(stats.wpm).toBe(Math.round((5 / 5) / (3000 / 60_000)));
  });

  it("un bot du Cercle réel avance puis gagne si le joueur n'a pas fini", () => {
    const simulation = createChaseBot(TEXT, 7);
    expect(botPosition(simulation, 0)).toBe(0);
    expect(botPosition(simulation, simulation.totalMs)).toBe(TEXT.length);
    let state = type(createChase(TEXT), "Le");
    expect(chaseTick(state, simulation, state.startedAt! + simulation.totalMs - 1)).toBe(state);
    state = chaseTick(state, simulation, state.startedAt! + simulation.totalMs + 50);
    expect(chaseOutcome(state, simulation)).toBe("lost");
  });

  it("le joueur gagne s'il finit avant le bot", () => {
    const simulation = createChaseBot(TEXT, 7);
    const state = type(createChase(TEXT), TEXT, 0, 30);
    expect(chaseOutcome(state, simulation)).toBe("won");
  });

  it("n'appelle aucun serveur : aucune requête pendant toute la partie", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("réseau interdit"));
    const simulation = createChaseBot(TEXT, 3);
    const state = type(createChase(TEXT), TEXT, 0, 50);
    chaseTick(state, simulation, 10_000);
    chaseStats(state, 10_000);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
