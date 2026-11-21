import { simulateBot, type BotSimulation } from "@/lib/bots/engine";
import { accuracy, netMpm } from "@/lib/race/metrics";
import { predictKeys, type Prediction } from "@/lib/race/typing-state";
import type { TextConfig } from "@/lib/text/types";

// Démonstration de la poursuite sur l'accueil : pure, sans serveur ni enregistrement.
// Mêmes règles que la course en mode correction : la mauvaise lettre bloque jusqu'à correction.

/** Pépin (niveau Novice), bot du Cercle réel : son rythme vient de `BOT_LEVELS`. */
export const CHASE_BOT_LEVEL = "noob" as const;

export function chaseTextConfig(language: TextConfig["textLanguage"]): TextConfig {
  return {
    textLanguage: language, textType: "COHERENT", wordCount: 20, complexity: "FACILE",
    punctuation: true, numbers: false, capitals: true, accents: true, includeChars: "", excludeChars: "",
  };
}

export type ChaseClue = { start: number; end: number };

/** Deux mots d'au moins 5 lettres, répartis dans le texte, qui servent d'indices. */
export function chaseClues(text: string): ChaseClue[] {
  const words = [...text.matchAll(/\p{L}{5,}/gu)].map((match) => ({ start: match.index, end: match.index + match[0].length }));
  if (words.length <= 2) return words;
  return [words[Math.floor(words.length / 3)], words[Math.floor((words.length * 2) / 3)]];
}

export type ChaseState = {
  prediction: Prediction;
  clues: ChaseClue[];
  cluesFound: number;
  keys: number;
  startedAt: number | null;
  finishedAt: number | null;
};

export type ChaseEvent = "correct" | "wrong" | "clue" | "finish" | "ignored";

export function createChase(text: string): ChaseState {
  return {
    prediction: { text, position: 0, errors: 0, fogUntil: 0, wrongPositions: [], currentError: false },
    clues: chaseClues(text), cluesFound: 0, keys: 0, startedAt: null, finishedAt: null,
  };
}

export function chaseType(state: ChaseState, key: string, now: number): { state: ChaseState; event: ChaseEvent } {
  if (state.finishedAt !== null || key.length !== 1) return { state, event: "ignored" };
  const before = state.prediction;
  const prediction = predictKeys(before, key, "CORRECTION");
  const advanced = prediction.position > before.position;
  const clueFound = advanced && state.clues.some((clue) => clue.end === prediction.position);
  const finished = prediction.position >= prediction.text.length;
  return {
    state: {
      ...state, prediction, keys: state.keys + 1, startedAt: state.startedAt ?? now,
      cluesFound: state.cluesFound + (clueFound ? 1 : 0), finishedAt: finished ? now : null,
    },
    event: finished ? "finish" : clueFound ? "clue" : advanced ? "correct" : "wrong",
  };
}

export function chaseStats(state: ChaseState, now: number) {
  const elapsed = state.startedAt === null ? 0 : (state.finishedAt ?? now) - state.startedAt;
  return {
    wpm: Math.round(netMpm(state.prediction.position, elapsed)),
    accuracy: Math.round(accuracy(state.keys - state.prediction.errors, state.keys)),
  };
}

export function createChaseBot(text: string, seed: number): BotSimulation {
  return simulateBot({ level: CHASE_BOT_LEVEL, seed, errorMode: "correction", text });
}

/** Position du bot, en caractères, après `elapsedMs` depuis la première frappe. */
export function botPosition(simulation: BotSimulation, elapsedMs: number): number {
  let position = 0;
  for (const stroke of simulation.keystrokes) {
    if (stroke.atMs > elapsedMs) break;
    position = stroke.position;
  }
  return position;
}

/** Le bot franchit la ligne avant le joueur : la partie s'arrête à cet instant. */
export function chaseTick(state: ChaseState, simulation: BotSimulation, now: number): ChaseState {
  if (state.finishedAt !== null || state.startedAt === null || now - state.startedAt < simulation.totalMs) return state;
  return { ...state, finishedAt: state.startedAt + simulation.totalMs };
}

export function chaseOutcome(state: ChaseState, simulation: BotSimulation): "playing" | "won" | "lost" {
  if (state.finishedAt === null || state.startedAt === null) return "playing";
  return state.finishedAt - state.startedAt < simulation.totalMs ? "won" : "lost";
}
