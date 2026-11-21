"use client";

import type { ReactNode } from "react";
import { useInView } from "./use-in-view";

/** Une pièce du fil : son repère s'allume quand le haut de la pièce passe le milieu de l'écran. */
export function ThreadChapter({ labelledBy, children }: { labelledBy: string; children: ReactNode }) {
  const { ref, inView } = useInView<HTMLElement>(0, "0px 0px -50% 0px");
  return <article ref={ref} aria-labelledby={labelledBy} data-lit={inView || undefined} className="home-chapter">
    <span aria-hidden="true" className="home-chapter-pin" />
    {children}
  </article>;
}
