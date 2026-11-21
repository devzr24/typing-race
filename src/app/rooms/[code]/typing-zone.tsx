"use client";

import { memo, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import type { Socket } from "socket.io-client";
import { inputClass } from "@/components/form-field";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { errorText } from "@/i18n/format";
import type { ErrorCode } from "@/i18n/messages";
import type { RaceSelf } from "@/lib/race/engine";
import { createInputBatcher } from "@/lib/race/input-batcher";
import { accuracy, netMpm } from "@/lib/race/metrics";
import { committedInput, initialTypingState, initialWord, predictKeys, predictWord, reduceTyping, textSegments, type Prediction, type TextSegment } from "@/lib/race/typing-state";
import type { ClientToServerEvents, ServerToClientEvents } from "@/lib/rooms/events";
import type { RaceConfig } from "@/lib/rooms/types";
import type { TrackBonus } from "./race-track";

const CIPHER_GLYPHS = "⌁◇∆≡⊕∴";

export const TypingZone = memo(function TypingZone({ self, selfId, code, startsAt, clockOffset, errorMode, socket, connected, bonus }: {
  self: RaceSelf; selfId: string; code: string; startsAt: number; clockOffset: number;
  errorMode: RaceConfig["errorMode"]; socket: Socket<ServerToClientEvents, ClientToServerEvents>;
  connected: boolean;
  bonus?: TrackBonus;
}) {
  const { m } = useI18n();
  const [state, dispatch] = useReducer((state: ReturnType<typeof initialTypingState>, action: Parameters<typeof reduceTyping>[1]) => reduceTyping(state, action, errorMode), self, initialTypingState);
  const [error, setError] = useState<ErrorCode | null>(null);
  const [notice, setNotice] = useState<{ type: "minus3" | "plus3" | "fog"; id: number } | null>(null);
  const [abandoning, setAbandoning] = useState(false);
  const [abandoned, setAbandoned] = useState(false);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [initialBonusId] = useState(bonus?.id ?? 0);
  const [showTypeNow] = useState(() => Date.now() + clockOffset - startsAt < 1000);
  const obtainedClue = bonus && bonus.id > initialBonusId;
  const input = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const batcher = useRef<ReturnType<typeof createInputBatcher> | null>(null);
  const prediction = useMemo(() => predictKeys(state.base, state.pending, errorMode), [state, errorMode]);
  const displayedWord = useRef(initialWord(self));
  const inputPrediction = useRef(prediction);
  const resyncWord = useRef(false);
  const frozen = !connected || abandoning || abandoned || prediction.position >= prediction.text.length;

  useEffect(() => {
    if (resyncWord.current || inputPrediction.current.position !== prediction.position || inputPrediction.current.text !== prediction.text) {
      resyncWord.current = false;
      displayedWord.current = initialWord(prediction);
      if (input.current && !composing.current) {
        input.current.value = displayedWord.current;
        input.current.setSelectionRange(displayedWord.current.length, displayedWord.current.length);
      }
    }
    inputPrediction.current = prediction;
  }, [prediction]);

  useEffect(() => {
    let through = 0;
    let active = true;
    // Une nouvelle instance après rechargement doit dépasser la séquence de l'ancienne.
    const sender = createInputBatcher(({ seq, keys }, acknowledge) => {
      const sentThrough = through + keys.length;
      socket.timeout(10000).emit("race:input", { code, seq, keys }, (timeout, response) => {
        if (!active) return;
        if (timeout || !response) {
          // L'acceptation est inconnue : room:watch rétablit une base certaine.
          socket.disconnect().connect();
          return;
        }
        if (!response.ok && response.error === "raceTooFast") {
          acknowledge(true);
          return;
        }
        through = sentThrough;
        dispatch({ type: "ack", through: sentThrough, response });
        setError(response.ok ? null : response.error);
        acknowledge(false);
      });
    }, Date.now());
    batcher.current = sender;
    const receiveSelf: ServerToClientEvents["race:self"] = (self) => {
      resyncWord.current = true;
      dispatch({ type: "self", self });
    };
    const receiveBonus: ServerToClientEvents["race:bonus"] = (grant) => {
      if (grant.targetId === selfId) setNotice((previous) => ({ type: grant.type, id: (previous?.id ?? 0) + 1 }));
    };
    const disconnect = () => sender.dispose();
    socket.on("race:self", receiveSelf);
    socket.on("race:bonus", receiveBonus);
    socket.on("disconnect", disconnect);
    const field = input.current;
    const beforeInput = (event: InputEvent) => {
      if (event.inputType === "insertFromPaste" || event.inputType === "insertFromDrop") event.preventDefault();
    };
    field?.addEventListener("beforeinput", beforeInput);
    // Le champ masqué sur mobile ne doit pas ouvrir le clavier virtuel.
    if (!window.matchMedia("(pointer: coarse) and (max-width: 767px)").matches) input.current?.focus();
    return () => {
      active = false;
      sender.dispose();
      batcher.current = null;
      socket.off("race:self", receiveSelf);
      socket.off("race:bonus", receiveBonus);
      socket.off("disconnect", disconnect);
      field?.removeEventListener("beforeinput", beforeInput);
    };
  }, [code, selfId, socket]);

  const correct = errorMode === "CORRECTION" ? prediction.position : Math.max(0, prediction.position - prediction.errors);
  const total = correct + prediction.errors;

  function consumeInput(field: HTMLInputElement, inputType = "", isComposing = false) {
    const keys = committedInput(field.value, composing.current || isComposing, inputType, displayedWord.current);
    if (keys === null) return;
    const append = field.selectionStart === field.value.length && field.selectionEnd === field.value.length;
    if (!frozen && socket.connected && keys && append) {
      displayedWord.current = predictWord(displayedWord.current, keys, inputPrediction.current, errorMode);
      inputPrediction.current = predictKeys(inputPrediction.current, keys, errorMode);
    }
    field.value = displayedWord.current;
    field.setSelectionRange(field.value.length, field.value.length);
    if (frozen || !socket.connected || !keys || !append) return;
    dispatch({ type: "keys", keys });
    batcher.current?.push(keys);
  }

  if (abandoned) return <p role="status">{m.race.provisional}: {m.race.statuses.abandoned}</p>;

  return <>
    <p className="typing-mobile rounded border border-line bg-card p-4">{m.race.keyboardRecommended}</p>
    <div className="typing-desktop relative isolate flex min-w-0 flex-col gap-4 rounded-xl border border-line bg-card p-4 sm:p-6">
      {showTypeNow ? <span className="race-type-now" aria-hidden="true">{m.race.typeNow}</span> : null}
      {obtainedClue ? <div key={bonus.id} className="race-clue" aria-hidden="true"><span className="race-clue-xp">{m.race.clue}</span></div> : null}
      <p className="sr-only" aria-live="polite">{obtainedClue ? <span key={bonus.id}>{m.race.clueObtained}</span> : null}</p>
      <RaceMetrics correct={correct} total={total} startsAt={startsAt} clockOffset={clockOffset} progress={Math.max(0, Math.min(1, prediction.position / Math.max(1, prediction.text.length)))} />
      <RaceText prediction={prediction} clockOffset={clockOffset} />
      <label className="flex flex-col gap-1">{m.race.inputLabel}
        <input ref={input} defaultValue={initialWord(self)} className={`${inputClass} min-h-11 w-full font-mono text-base`} disabled={frozen} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
          onSelect={(event) => {
            if (composing.current) return;
            const field = event.currentTarget;
            field.setSelectionRange(field.value.length, field.value.length);
          }}
          onPaste={(event) => event.preventDefault()} onDrop={(event) => event.preventDefault()}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={(event) => {
            composing.current = false;
            consumeInput(event.currentTarget);
          }}
          onKeyDown={(event) => {
            if (composing.current || event.nativeEvent.isComposing) return;
            if (event.key === "Enter" || event.key === "Backspace") event.preventDefault();
          }}
          onChange={(event) => {
            const native = event.nativeEvent as InputEvent;
            consumeInput(event.currentTarget, native.inputType, native.isComposing);
          }} />
      </label>
      <p aria-live="polite">{notice ? <span key={notice.id}>{m.race.bonuses[notice.type]}</span> : null}</p>
      {error ? <p role="alert" className="flex items-start gap-2 text-alert"><CircleAlert size={18} className="shrink-0" aria-hidden="true" />{errorText(m, error)}</p> : null}
    </div>
    <Button variant="danger" className="self-start" disabled={frozen} onClick={() => setConfirmAbandon(true)}>{m.race.abandon}</Button>
    <ConfirmDialog open={confirmAbandon} onCancel={() => setConfirmAbandon(false)} onClose={() => input.current?.focus()}
      title={m.race.confirmAbandonTitle} description={m.race.abandonDescription}
      confirmLabel={m.race.abandon} cancelLabel={m.race.cancel} confirmDisabled={frozen}
      onConfirm={() => {
        if (!connected || !socket.connected) return;
        setConfirmAbandon(false);
        batcher.current?.dispose();
        setAbandoning(true);
        socket.timeout(10000).emit("race:abandon", { code }, (timeout, response) => {
          setAbandoning(false);
          if (timeout || !response) {
            setError("serverError");
            socket.disconnect().connect();
          } else if (!response.ok) {
            setError(response.error);
            socket.disconnect().connect();
          } else setAbandoned(true);
        });
      }} />
  </>;
});

const RaceText = memo(function RaceText({ prediction, clockOffset }: { prediction: Prediction; clockOffset: number }) {
  const { m } = useI18n();
  const [expiredFog, setExpiredFog] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setExpiredFog(prediction.fogUntil), Math.max(0, prediction.fogUntil - Date.now() - clockOffset));
    return () => clearTimeout(timer);
  }, [prediction.fogUntil, clockOffset]);
  const fogged = prediction.fogUntil > expiredFog;
  // Le mot courant et les deux suivants restent lisibles. Aucun état de frappe n'est modifié.
  const upcoming = [...prediction.text.slice(prediction.position).matchAll(/\S+/g)].slice(0, 3);
  const lastWord = upcoming.at(-1);
  const clearThrough = lastWord ? prediction.position + lastWord.index + lastWord[0].length : prediction.text.length;
  return <section aria-label={m.room.raceText} className="race-text whitespace-pre-wrap break-words rounded-md border border-line bg-night p-3 font-mono text-base leading-loose sm:p-4 sm:text-lg">
    <span className="sr-only race-text-source">{prediction.text}</span>
    {textSegments(prediction, fogged).flatMap((segment) => segment.text.split("").map((text, offset) => <RaceTextSegment key={segment.start + offset} {...segment} text={text} start={segment.start + offset} encrypted={segment.start + offset >= clearThrough && /\S/.test(text)} />))}
  </section>;
}, (previous, next) => previous.clockOffset === next.clockOffset
  && previous.prediction.text === next.prediction.text
  && previous.prediction.position === next.prediction.position
  && previous.prediction.currentError === next.prediction.currentError
  && previous.prediction.fogUntil === next.prediction.fogUntil
  && previous.prediction.wrongPositions.length === next.prediction.wrongPositions.length
  && previous.prediction.wrongPositions.every((position, index) => position === next.prediction.wrongPositions[index]));

const RaceTextSegment = memo(function RaceTextSegment({ text, state, fogged, start, encrypted }: TextSegment & { encrypted: boolean }) {
  const classes = { correct: "text-cyan underline decoration-cyan/50 underline-offset-4", error: "bg-alert/15 text-alert underline decoration-double underline-offset-4", current: "border-b-2 border-ink bg-cyan text-night", remaining: "text-ink" };
  return <span aria-hidden="true" data-encrypted={encrypted} data-cipher={/\S/.test(text) ? CIPHER_GLYPHS[(start * 7 + 3) % CIPHER_GLYPHS.length] : undefined} className={`race-letter ${classes[state]}${fogged ? " race-fog" : ""}`}><span className="race-letter-clear">{text}</span></span>;
});

function RaceMetrics({ correct, total, startsAt, clockOffset, progress }: { correct: number; total: number; startsAt: number; clockOffset: number; progress: number }) {
  const { locale, m } = useI18n();
  const [now, setNow] = useState(startsAt);
  const offsetRef = useRef(clockOffset);
  const number = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }), [locale]);
  const percent = useMemo(() => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }), [locale]);
  useEffect(() => {
    offsetRef.current = clockOffset;
  }, [clockOffset]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now() + offsetRef.current), 100);
    return () => clearInterval(timer);
  }, []);
  return <>
    <dl className="grid grid-cols-3 gap-3 tabular-nums">
      <div className="flex min-w-0 flex-col"><dt className="order-last text-sm text-mist">{m.race.netMpm}</dt><dd className="font-display text-4xl font-semibold leading-none sm:text-5xl">{number.format(netMpm(correct, Math.max(0, now - startsAt)))}</dd></div>
      <div className="flex min-w-0 flex-col"><dt className="order-last text-sm text-mist">{m.race.accuracy}</dt><dd className="font-display text-4xl font-semibold leading-none sm:text-5xl">{percent.format(accuracy(correct, total) / 100)}</dd></div>
      <div className="flex min-w-0 flex-col"><dt className="order-last text-sm text-mist">{m.race.progress}</dt><dd className="font-display text-4xl font-semibold leading-none text-cyan sm:text-5xl">{percent.format(progress)}</dd></div>
    </dl>
    <div role="progressbar" aria-label={m.race.progress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} className="race-progress">
      <span style={{ transform: `scaleX(${progress})` }} />
    </div>
  </>;
}
