"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { nextTabIndex } from "@/components/ui/tab-navigation";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import type { Suspect } from "@/lib/home/suspects";
import { DecodedText } from "./decoded-text";

/** Fichier des suspects : vignettes (boutons à bascule, flèches au clavier) et fiche en grille. */
export function SuspectsFile({ suspects }: { suspects: Suspect[] }) {
  const { m } = useI18n();
  const [index, setIndex] = useState(0);
  const [swapped, setSwapped] = useState(false);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);
  const suspect = suspects[index];
  const text = m.home.suspects[suspect.id];
  const campName = suspect.camp === "agence" ? m.home.campAgence : m.home.campCercle;
  const level = suspect.level ? m.room.botLevels[suspect.level] : "level" in text ? text.level : "";
  const speed = suspect.wpm ? format(m.home.speedRange, { min: suspect.wpm.min, max: suspect.wpm.max }) : "speed" in text ? text.speed : "";
  const choose = (next: number) => { setIndex(next); setSwapped(true); };
  return <div>
    <div className="home-dossier">
      <div className="home-portrait" data-camp={suspect.camp} data-swapped={swapped || undefined}>
        <div key={suspect.id} className="home-portrait-swap">
          <Image src={`/characters/${suspect.id}-neutre.webp`} alt={`${text.name}, ${campName}`} width={512} height={512} sizes="(min-width: 860px) 36rem, 100vw" className="home-portrait-image" />
          <span className="home-scan" aria-hidden="true" />
        </div>
        <span className="home-portrait-corner font-mono text-sm uppercase text-mist">
          {format(m.home.suspectFile, { number: String(index + 1).padStart(2, "0"), total: String(suspects.length).padStart(2, "0") })}
        </span>
      </div>
      <div className="home-specs" aria-live="polite">
        <h3 className="home-spec-name"><DecodedText text={text.name} skipFirst /></h3>
        <p className="home-spec-bio">{text.bio}</p>
        <dl className="home-spec-grid">
          <div><dt>{m.home.camp}</dt><dd className="home-camp" data-camp={suspect.camp}><i aria-hidden="true" />{campName}</dd></div>
          <div><dt>{m.home.level}</dt><dd>{level}</dd></div>
          <div><dt>{m.home.speed}</dt><dd>{speed}</dd></div>
          <div><dt>{m.home.sign}</dt><dd>{text.sign}</dd></div>
        </dl>
      </div>
    </div>
    <div role="group" aria-label={m.home.suspectsPick} className="home-thumbs">
      {suspects.map((item, position) => <button
        key={item.id}
        ref={(button) => { thumbs.current[position] = button; }}
        type="button"
        aria-pressed={position === index}
        aria-label={`${m.home.suspects[item.id].name}, ${item.camp === "agence" ? m.home.campAgence : m.home.campCercle}`}
        data-camp={item.camp}
        className="home-thumb"
        onClick={() => choose(position)}
        onKeyDown={(event) => {
          const next = nextTabIndex(event.key, position, suspects.length);
          if (next === null) return;
          event.preventDefault();
          choose(next);
          thumbs.current[next]?.focus();
        }}
      >
        <Image src={`/characters/${item.id}-icone.webp`} alt="" width={128} height={128} />
      </button>)}
    </div>
  </div>;
}
