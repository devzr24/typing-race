"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useEffectsEnabled } from "@/components/gadgets";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { useInView } from "./use-in-view";

const STEP_MS = 750;

/**
 * Rendu du face-à-face de la salle (classes `.face-off-*`) sans salle ni serveur :
 * Kei pour l'Agence, Monsieur Corbeau pour le Cercle, puis 3, 2, 1, « Tapez ! ».
 */
export function ThreadFaceOff() {
  const { m } = useI18n();
  const t = m.homeThread;
  const effects = useEffectsEnabled();
  const { ref, inView } = useInView<HTMLDivElement>(0.5);
  // Le décor n'est demandé qu'à l'approche de la scène.
  const { ref: approach, inView: near } = useInView<HTMLSpanElement>(0, "0px 0px 600px 0px");
  const [run, setRun] = useState(0);
  const [count, setCount] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  const sequence = ["3", "2", "1", m.race.typeNow];

  function clear() {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }
  function schedule() {
    clear();
    // Sans effets : scène fixe, pas de décompte.
    if (!effects) return;
    sequence.forEach((value, index) => timers.current.push(window.setTimeout(() => setCount(value), 200 + index * STEP_MS)));
    timers.current.push(window.setTimeout(() => setCount(null), 200 + sequence.length * STEP_MS + 200));
  }
  // La scène ne joue qu'en entrant à l'écran (les animations CSS attendent `data-play`).
  useEffect(() => {
    if (inView) schedule();
    return clear;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, effects]);

  const camps = [
    { camp: "agence", name: t.kei, image: "/characters/kei-neutre.webp" },
    { camp: "cercle", name: m.characters.corbeau.name, image: "/characters/corbeau-neutre.webp" },
  ] as const;
  return <div className="home-faceoff" ref={ref} data-play={inView || undefined}>
    <div className="face-off-stage" role="img" aria-label={t.faceOff.alt}>
      <span ref={approach} aria-hidden="true" className="home-faceoff-decor" data-near={near || undefined} />
      <div key={run} className="face-off-arena">
        {camps.map(({ camp, name, image }) => <div key={camp} data-camp={camp} className="face-off-camp character-portrait">
          <p className="home-camp relative justify-center text-center font-display text-2xl font-bold uppercase" data-camp={camp}>{t.camps[camp]}</p>
          <Image
            src={image}
            alt=""
            width={512}
            height={512}
            sizes="(min-width: 640px) 18rem, (min-width: 480px) 13rem, 40vw"
            className="relative mx-auto mt-3 h-52 w-full object-contain object-bottom sm:h-72"
          />
          <p className="relative mt-2 break-words text-center font-display text-xl font-semibold">{name}</p>
        </div>)}
        <p className="face-off-vs font-manga" aria-hidden="true">{m.room.versus}</p>
        <span className="face-off-burst" aria-hidden="true" />
        <span className="face-off-flash" aria-hidden="true" />
      </div>
      <div className="face-off-countdown" aria-hidden="true">
        {count ? <p key={count} className="face-off-count font-manga text-7xl text-cyan sm:text-8xl">{count}</p> : null}
      </div>
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
      <Button variant="secondary" onClick={() => { setRun((value) => value + 1); setCount(null); schedule(); }}>{t.faceOff.replay}</Button>
      <p className="flex items-center gap-3 font-mono text-sm uppercase tracking-wider text-mist">
        <span className="home-camp" data-camp="agence">{t.camps.agence}</span>
        <span>{m.room.versus}</span>
        <span className="home-camp" data-camp="cercle">{t.camps.cercle}</span>
      </p>
    </div>
  </div>;
}
