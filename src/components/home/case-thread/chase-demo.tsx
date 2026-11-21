"use client";

import { CircleAlert } from "lucide-react";
import Image from "next/image";
import { memo, useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type KeyboardEvent } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { PaperCard } from "@/components/ui/paper-card";
import { Stamp } from "@/components/ui/stamp";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { botPosition, chaseOutcome, chaseStats, chaseTick, chaseType, createChase, createChaseBot } from "@/lib/home/chase-demo";
import { characterState, type Prediction } from "@/lib/race/typing-state";
import { useInView } from "./use-in-view";

const CIPHER_GLYPHS = "⌁◇∆≡⊕∴";
// Mêmes styles de lettres que la vraie course (typing-zone.tsx).
const LETTER_CLASSES = {
  correct: "text-cyan underline decoration-cyan/50 underline-offset-4",
  error: "bg-alert/15 text-alert underline decoration-double underline-offset-4",
  current: "border-b-2 border-ink bg-cyan text-night",
  remaining: "text-ink",
};

function Lanes({ me, bot }: { me: number; bot: number }) {
  const { locale, m } = useI18n();
  const t = m.homeThread.chase;
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const opponent = m.characters.pepin.name;
  const lanes = [
    { camp: "agence", icon: "/characters/kei-icone.webp", tag: t.you, name: t.you, value: me },
    { camp: "cercle", icon: "/characters/pepin-icone.webp", name: opponent, value: bot,
      tag: format(t.opponent, { name: opponent, camp: m.homeThread.camps.cercle, level: m.room.botLevels.NOOB }) },
  ] as const;
  return <div className="grid gap-2.5" role="group" aria-label={t.lanes}>
    {lanes.map((lane) => <div key={lane.camp} className="home-lane" role="progressbar" aria-valuemin={0} aria-valuemax={100}
      aria-valuenow={Math.round(lane.value * 100)} aria-label={format(t.progress, { name: lane.name, percent: percent.format(lane.value) })}>
      <Image src={lane.icon} alt="" width={40} height={40} className="home-runner" data-camp={lane.camp}
        style={{ "--p": lane.value.toFixed(3) } as CSSProperties} />
      <span className="home-lane-tag home-camp" data-camp={lane.camp}>{lane.tag}</span>
    </div>)}
  </div>;
}

const Passage = memo(function Passage({ prediction, clues }: { prediction: Prediction; clues: { start: number; end: number }[] }) {
  const { text, position } = prediction;
  const { ref, inView } = useInView<HTMLParagraphElement>(0, "350px");
  // Le mot courant et les deux suivants restent lisibles ; la suite est chiffrée (comme en course).
  const upcoming = [...text.slice(position).matchAll(/\S+/g)].slice(0, 3);
  const last = upcoming.at(-1);
  const clearThrough = last ? position + last.index + last[0].length : text.length;
  // Le texte réserve la place dès le rendu serveur. Les éléments par caractère ne sont utiles qu’à proximité de la scène.
  return <p ref={ref} aria-hidden="true" className="home-passage">
    {inView || position > 0 || prediction.currentError ? text.split("").map((letter, index) => {
      const visible = /\S/.test(letter);
      return <span key={index} data-encrypted={visible && index >= clearThrough}
        data-cipher={visible ? CIPHER_GLYPHS[(index * 7 + 3) % CIPHER_GLYPHS.length] : undefined}
        data-clue={clues.some((clue) => index >= clue.start && index < clue.end) || undefined}
        className={`race-letter ${LETTER_CLASSES[characterState(index, prediction)]}`}>
        <span className="race-letter-clear">{letter}</span>
      </span>;
    }) : text}
  </p>;
});

function ChasePlay({ text, seed }: { text: string; seed: number }) {
  const { locale, m } = useI18n();
  const t = m.homeThread.chase;
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(() => createChase(text));
  const [now, setNow] = useState(0);
  const [flash, setFlash] = useState(0);
  const [focused, setFocused] = useState(false);
  const simulation = useMemo(() => createChaseBot(text, seed + attempt), [text, seed, attempt]);
  const outcome = chaseOutcome(state, simulation);
  const running = state.startedAt !== null && state.finishedAt === null;
  const stats = chaseStats(state, now || state.startedAt || 0);
  const elapsed = state.startedAt === null ? 0 : (state.finishedAt ?? now) - state.startedAt;
  const botPlace = outcome === "lost" ? text.length : botPosition(simulation, elapsed);
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      setState((previous) => chaseTick(previous, simulation, current));
    }, 100);
    return () => window.clearInterval(timer);
  }, [running, simulation]);

  function restart() {
    setState(createChase(text));
    setNow(0);
    setAttempt((value) => value + 1);
    input.current?.focus({ preventScroll: true });
  }

  // Comme la vraie course : rien n'est lu ni vidé pendant une composition (touche morte), on traite à `compositionend`.
  function type(field: HTMLInputElement, isComposing = false) {
    if (composing.current || isComposing) return;
    const value = field.value;
    field.value = "";
    const at = Date.now();
    let next = state;
    let clue = false;
    for (const key of value) {
      const result = chaseType(next, key, at);
      next = result.state;
      clue ||= result.event === "clue";
    }
    if (next === state) return;
    setState(next);
    setNow(at);
    if (clue) setFlash((value) => value + 1);
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    restart();
  }

  const opponent = m.characters.pepin.name;
  return <div className="home-chase" onClick={() => input.current?.focus({ preventScroll: true })}>
    {flash ? <div key={flash} className="race-clue" aria-hidden="true"><span className="race-clue-xp">{m.race.clue}</span></div> : null}
    <Lanes me={state.prediction.position / text.length} bot={botPlace / text.length} />
    <label htmlFor={inputId} className="sr-only">{t.label}</label>
    <input id={inputId} ref={input} className="sr-only" type="text" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
      onChange={(event: ChangeEvent<HTMLInputElement>) => type(event.currentTarget, (event.nativeEvent as InputEvent).isComposing)}
      onCompositionStart={() => { composing.current = true; }}
      onCompositionEnd={(event) => { composing.current = false; type(event.currentTarget); }} onKeyDown={keyDown} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      onPaste={(event) => event.preventDefault()} onDrop={(event) => event.preventDefault()} />
    <Passage prediction={state.prediction} clues={state.clues} />
    <p className="sr-only">{text}</p>
    <div className="min-h-6" aria-live="polite">
      {state.prediction.currentError ? <p role="alert" className="flex items-start gap-2 text-alert">
        <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />{t.wrong}
      </p> : null}
    </div>
    <dl className="flex flex-wrap items-baseline gap-x-8 gap-y-3 tabular-nums">
      <div className="flex flex-col"><dt className="order-last text-sm text-mist">{m.race.mpm}</dt><dd className="font-display text-4xl font-extrabold leading-none">{number.format(stats.wpm)}</dd></div>
      <div className="flex flex-col"><dt className="order-last text-sm text-mist">{m.race.accuracy}</dt><dd className="font-display text-4xl font-extrabold leading-none">{percent.format(stats.accuracy / 100)}</dd></div>
      <div className="flex flex-col"><dt className="order-last text-sm text-mist">{t.clues}</dt><dd className="font-display text-4xl font-extrabold leading-none">{format(t.cluesCount, { found: state.cluesFound, total: state.clues.length })}</dd></div>
    </dl>
    <p className="text-sm text-mist">{focused ? t.hintActive : t.hint}</p>
    {outcome !== "playing" ? <PaperCard tilt={0} role="status" className="home-result relative space-y-2 p-4">
      <Stamp className="absolute -top-3 right-4 text-base">{outcome === "won" ? m.room.reveal.solved : m.room.reveal.escaped}</Stamp>
      <p className="pr-2 pt-2 font-display text-2xl font-extrabold uppercase">{format(outcome === "won" ? t.won : t.lost, { name: opponent })}</p>
      <p>{format(t.result, { mpm: number.format(stats.wpm), accuracy: percent.format(stats.accuracy / 100), found: state.cluesFound, total: state.clues.length })}</p>
      <Button variant="secondary" onClick={(event) => { event.stopPropagation(); restart(); }}>{t.restart}</Button>
    </PaperCard> : null}
  </div>;
}

/** Poursuite jouable côté navigateur : aucune requête, aucun enregistrement. Sans texte, la scène reste sans partie jouable. */
export function ThreadChase({ text, seed }: { text: string | null; seed: number }) {
  const { m } = useI18n();
  if (text) return <ChasePlay text={text} seed={seed} />;
  return <div className="home-chase">
    <Lanes me={0} bot={0} />
    <Banner>{m.homeThread.chase.unavailable}</Banner>
  </div>;
}
