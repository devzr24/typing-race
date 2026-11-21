"use client";

import { Pause, Play } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import type { Dispatch } from "@/lib/home/dispatches";

/** Au moins six dépêches par bande, pour que le défilement ne laisse jamais de vide. */
const MIN_ITEMS = 6;

/**
 * Bandeau des dépêches : liste lisible (`ul`), doublon visuel masqué aux lecteurs d'écran,
 * défilement en pause au survol, au focus et par le bouton ; liste statique en `fx-off`.
 */
export function DispatchTicker({ dispatches }: { dispatches: Dispatch[] }) {
  const { m } = useI18n();
  const [paused, setPaused] = useState(false);
  if (!dispatches.length) return null;
  const repeats = Math.ceil(MIN_ITEMS / dispatches.length);
  const band = (hidden: boolean) => Array.from({ length: repeats }, (_, repeat) => dispatches.map((dispatch) => (
    <li key={`${repeat}-${dispatch.number}`} aria-hidden={hidden || repeat > 0 ? true : undefined}>
      <span className="home-ticker-tag">{dispatch.number}</span>
      {format(m.home.dispatch, { name: dispatch.name, wpm: dispatch.wpm })}
    </li>
  )));
  const Icon = paused ? Play : Pause;
  return <div className="home-dispatches" data-paused={paused || undefined}>
    <div className="home-ticker">
      <div className="home-ticker-track">
        <ul aria-label={m.home.dispatches}>{band(false)}</ul>
        <ul aria-hidden="true">{band(true)}</ul>
      </div>
    </div>
    <button type="button" aria-pressed={paused} onClick={() => setPaused(!paused)} className="home-ticker-pause">
      <Icon size={16} aria-hidden="true" />{m.home.pauseTicker}
    </button>
  </div>;
}
