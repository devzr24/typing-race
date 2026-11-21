"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Stamp } from "@/components/ui/stamp";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { OPENING_COOKIE, OPENING_COOKIE_MAX_AGE } from "@/lib/home/opening";
import { tokenMs } from "./tokens";

/**
 * Écran d'ouverture « Dossier ouvert », première visite seulement (le serveur ne le rend pas si le cookie
 * existe). Superposé à la page déjà rendue : la chronologie est en CSS (1,2 s), le JavaScript ne fait
 * que le pourcentage, le cookie et « Passer ». Coupé en `fx-off` et en mouvement réduit.
 */
export function OpeningScreen({ caseNumber }: { caseNumber: string | null }) {
  const { m } = useI18n();
  const [closed, setClosed] = useState(false);
  const percent = useRef<HTMLSpanElement>(null);
  const step = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    document.cookie = `${OPENING_COOKIE}=1; path=/; max-age=${OPENING_COOKIE_MAX_AGE}; samesite=lax`;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setClosed(true); };
    document.addEventListener("keydown", onKey);
    const duration = tokenMs("--duration-impact");
    const start = performance.now();
    const tick = () => {
      const progress = Math.min(1, (performance.now() - start) / duration);
      if (percent.current) percent.current.textContent = `${Math.round(progress * 100)} %`;
      const label = m.home.opening.steps[Math.min(m.home.opening.steps.length - 1, Math.floor(progress * m.home.opening.steps.length))];
      if (step.current && step.current.textContent !== label) step.current.textContent = label;
    };
    const interval = window.setInterval(tick, 80);
    const end = window.setTimeout(() => { window.clearInterval(interval); tick(); }, duration);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearInterval(interval);
      window.clearTimeout(end);
    };
  }, [m]);
  if (closed) return null;
  return <div role="status" className="home-opening" onAnimationEnd={(event) => { if (event.target === event.currentTarget) setClosed(true); }}>
    <span className="sr-only">{m.home.opening.label}</span>
    <div className="home-opening-shutter" data-half="top" aria-hidden="true" />
    <div className="home-opening-shutter" data-half="bottom" aria-hidden="true" />
    <div className="home-opening-core" aria-hidden="true">
      <Image src="/characters/kei-icone.webp" alt="" width={80} height={80} className="home-opening-kei" />
      {caseNumber ? <span className="font-mono text-sm uppercase tracking-widest text-mist">{format(m.home.opening.file, { number: caseNumber })}</span> : null}
      <span ref={percent} className="home-opening-percent">0 %</span>
      <i className="home-opening-bar"><i /></i>
      <span ref={step} className="text-mist">{m.home.opening.steps[0]}</span>
      <Stamp className="home-opening-stamp">{m.home.opening.stamp}</Stamp>
    </div>
    <Button variant="discreet" className="home-opening-skip" onClick={() => setClosed(true)}>{m.home.opening.skip}</Button>
  </div>;
}
