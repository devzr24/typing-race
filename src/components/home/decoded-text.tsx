"use client";

import { useEffect, useRef, useState } from "react";
import { useEffectsEnabled } from "@/components/gadgets";
import { decodeFrame } from "@/lib/decode";
import { tokenMs } from "./tokens";

/** Image du déchiffrement : les lettres déjà « posées » sont définitives, les espaces restent à leur place. */
function frameOf(text: string, settled: number): string {
  const scrambled = decodeFrame(text, settled);
  return [...text].map((char, i) => (char === " " || i < settled ? char : scrambled[i])).join("");
}

/**
 * Texte qui se déchiffre à chaque changement de `text` (et au premier affichage sauf `skipFirst`) en
 * un jeton `--duration-impact`. `step` décale le départ d'une demi-durée `--duration-instant` par cran.
 * Le texte réel reste dans le DOM pour les lecteurs d'écran ; les lettres tirées au hasard sont décoratives.
 */
export function DecodedText({ text, step = 0, skipFirst = false, decorative = false, className }: {
  text: string; step?: number; skipFirst?: boolean; decorative?: boolean; className?: string;
}) {
  const effects = useEffectsEnabled();
  const [frame, setFrame] = useState(text);
  const mounted = useRef(false);
  useEffect(() => {
    const first = !mounted.current;
    mounted.current = true;
    if (!effects || (first && skipFirst)) { setFrame(text); return; }
    let raf = 0;
    const duration = tokenMs("--duration-impact");
    const start = performance.now() + step * tokenMs("--duration-instant") / 2;
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      setFrame(progress >= 1 ? text : frameOf(text, Math.floor(progress * text.length)));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, effects, step, skipFirst]);
  return <>
    {decorative ? null : <span className="sr-only">{text}</span>}
    <span aria-hidden="true" className={className}>{frame}</span>
  </>;
}
