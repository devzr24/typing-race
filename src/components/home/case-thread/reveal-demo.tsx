"use client";

import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Stamp } from "@/components/ui/stamp";
import { useI18n } from "@/i18n/client";
import { useInView } from "./use-in-view";

/** Les cases de la révélation (`.reveal-*`, `panel-in`), jouées en démonstration puis rejouables. */
export function ThreadReveal() {
  const { m } = useI18n();
  const t = m.homeThread.reveal;
  const { ref, inView } = useInView<HTMLDivElement>();
  const [run, setRun] = useState(0);
  return <div ref={ref} data-play={inView || undefined} className="home-reveal flex min-w-0 flex-col gap-4">
    <div key={run} className="reveal-board" role="img" aria-label={t.alt}>
      <div className="reveal-panel">
        <span aria-hidden="true" className="reveal-sfx font-manga">{t.surprise}</span>
        <Image src="/characters/kei-surpris.webp" alt="" width={512} height={512} className="mx-auto h-48 w-full object-contain object-bottom sm:h-56" />
      </div>
      <div className="reveal-panel">
        <span aria-hidden="true" className="reveal-sfx font-manga">{t.defeat}</span>
        <Image src="/characters/fantome-defaite.webp" alt="" width={512} height={512} className="mx-auto h-48 w-full object-contain object-bottom sm:h-56" />
      </div>
      <div className="reveal-panel reveal-impact md:col-span-2">
        <Stamp className="reveal-final-stamp absolute left-4 top-4 z-10 max-w-[60%] break-words py-1 text-2xl sm:text-4xl">{m.room.reveal.solved}</Stamp>
        <Image src="/characters/kei-victoire.webp" alt="" width={512} height={512} className="mx-auto h-64 w-full object-contain object-bottom sm:h-80" />
      </div>
    </div>
    <div>
      <Button variant="secondary" onClick={() => setRun((value) => value + 1)}>{t.replay}</Button>
    </div>
  </div>;
}
