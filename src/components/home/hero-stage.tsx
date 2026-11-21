"use client";

import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";
import { DecodedText } from "./decoded-text";

const NARROW = "(max-width: 767px)";

/**
 * Décor en calques du héros : parallaxe légère au défilement et à la souris.
 * Un seul écouteur passif par événement ; les calques ne lisent que des variables CSS (`transform`).
 * Tout est coupé en `fx-off`, en mouvement réduit, au toucher et (souris) sous 768 px.
 */
export function HeroStage({ name, keiAlt, children }: { name: string; keiAlt: string; children: ReactNode }) {
  const stage = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = matchMedia(NARROW);
    const coarse = matchMedia("(pointer: coarse)");
    let mx = 0;
    let my = 0;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const off = reduce.matches || document.documentElement.classList.contains("fx-off");
      const y = off ? 0 : Math.min(window.scrollY, window.innerHeight * 1.2);
      const pointer = off || narrow.matches || coarse.matches;
      node.style.setProperty("--hero-y", String(y));
      node.style.setProperty("--hero-mx", String(pointer ? 0 : mx));
      node.style.setProperty("--hero-my", String(pointer ? 0 : my));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const onPointer = (event: PointerEvent) => {
      mx = event.clientX / window.innerWidth - 0.5;
      my = event.clientY / window.innerHeight - 0.5;
      schedule();
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    schedule();
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("pointermove", onPointer);
      cancelAnimationFrame(frame);
    };
  }, []);
  const letters = [...name.toUpperCase()];
  return <section ref={stage} className="home-hero" aria-labelledby="home-title">
    <div className="home-hero-decor" aria-hidden="true">
      <Image src="/decors/decor-bureau-nuit.webp" alt="" fill sizes="100vw" loading="eager" fetchPriority="high" className="object-cover" />
    </div>
    <div className="home-hero-veil" aria-hidden="true" />
    <div className="home-wordmark" aria-hidden="true">
      {letters.map((letter, index) => <span key={index} data-accent={index === 3 ? "" : undefined}>
        <DecodedText text={letter} step={index} decorative />
      </span>)}
    </div>
    <Image
      src="/characters/kei-neutre.webp"
      alt={keiAlt}
      width={512}
      height={512}
      sizes="(max-width: 760px) 70vw, (max-width: 1113px) 46vw, 32rem"
      preload
      className="home-hero-kei"
    />
    {children}
  </section>;
}
