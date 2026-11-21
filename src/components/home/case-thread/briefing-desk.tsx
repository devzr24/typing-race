"use client";

import Image from "next/image";
import { PaperCard } from "@/components/ui/paper-card";
import { Stamp } from "@/components/ui/stamp";
import { ROOM_CODE_LENGTH } from "@/lib/rooms/code";
import { useI18n } from "@/i18n/client";
import { useInView } from "./use-in-view";

type CharacterIcon = "kei" | "bourdon" | "onyx" | "doc-vega" | "pepin" | "fantome" | "recrue";

// Salles d'exemple : le code est caviardé (aucune valeur lisible) ; seuls les personnages et leurs camps sont ceux du jeu.
const FICHES: { camps: ("agence" | "cercle")[]; who: CharacterIcon[]; running?: true }[] = [
  { camps: ["agence", "cercle"], who: ["kei", "bourdon", "onyx"], running: true },
  { camps: ["agence"], who: ["doc-vega"] },
  { camps: ["cercle"], who: ["pepin", "fantome", "recrue"] },
];

export function ThreadBriefingDesk() {
  const { m } = useI18n();
  const t = m.homeThread;
  const { ref, inView } = useInView<HTMLDivElement>();
  return <div ref={ref} data-play={inView || undefined} className="home-desk">
    {FICHES.map((fiche, index) => <PaperCard key={index} tilt={0} className="home-fiche">
      {fiche.running ? <Stamp className="home-stamp">{t.briefing.stamp}</Stamp> : null}
      <p className="pe-20 font-mono text-sm uppercase tracking-wider">{t.briefing.example}</p>
      <p aria-hidden="true" className="home-redacted">{Array.from({ length: ROOM_CODE_LENGTH }, (_, bar) => <span key={bar} />)}</p>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-base">
        {fiche.camps.map((camp) => <span key={camp} className="home-camp" data-camp={camp}>{t.camps[camp]}</span>)}
      </p>
      <p className="mt-4 flex">
        {fiche.who.map((id) => <Image key={id} src={`/characters/${id}-icone.webp`} alt="" width={40} height={40}
          className="-me-2.5 size-10 rounded-full border-2 border-paper bg-card" />)}
      </p>
    </PaperCard>)}
  </div>;
}
