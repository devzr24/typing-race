"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { SlidersHorizontal, Volume2, VolumeX, Zap, ZapOff } from "lucide-react";
import { LanguageSelect, ThemeSelect } from "@/components/preferences";
import type { Theme } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { EFFECTS_COOKIE, PREFERENCE_COOKIE_MAX_AGE, SOUND_COOKIE } from "@/i18n/config";
import { sounds, type SoundName } from "@/lib/sound";

function writeCookie(name: string, value: string | null) {
  document.cookie =
    value === null
      ? `${name}=; path=/; max-age=0; samesite=lax`
      : `${name}=${value}; path=/; max-age=${PREFERENCE_COOKIE_MAX_AGE}; samesite=lax`;
}

function subscribeReducedMotion(onChange: () => void) {
  const query = matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Vrai si le système demande de réduire les animations. */
function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true, // Pas de mouvement avant de connaître la préférence du navigateur.
  );
}

type Feedback = {
  sound: boolean;
  effects: boolean;
  reducedMotion: boolean;
  setSound: (on: boolean) => void;
  setEffects: (on: boolean) => void;
  play: (name: SoundName) => void;
};

const FeedbackContext = createContext<Feedback | null>(null);

export function useFeedback(): Feedback {
  const value = use(FeedbackContext);
  if (!value) throw new Error("useFeedback doit être utilisé dans un FeedbackProvider.");
  return value;
}

/** Préférences Son / Effets (mémorisées en cookie) et sons de l'interface. */
export function FeedbackProvider({
  initialSound,
  initialEffects,
  children,
}: {
  initialSound: boolean;
  initialEffects: boolean;
  children: ReactNode;
}) {
  const [sound, setSoundState] = useState(initialSound);
  const [effects, setEffectsState] = useState(initialEffects);
  const reducedMotion = useReducedMotion();
  const soundRef = useRef(sound);
  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  const play = useCallback((name: SoundName) => {
    if (soundRef.current) sounds[name]();
  }, []);

  const setSound = useCallback((on: boolean) => {
    setSoundState(on);
    writeCookie(SOUND_COOKIE, on ? "on" : null);
    if (on) sounds.click(); // confirme l'activation (et débloque l'audio du navigateur)
  }, []);

  const setEffects = useCallback((on: boolean) => {
    setEffectsState(on);
    writeCookie(EFFECTS_COOKIE, on ? null : "off");
    document.documentElement.classList.toggle("fx-off", !on);
  }, []);

  // Survol des boutons principaux et clic sur les boutons : délégation sur tout le document.
  useEffect(() => {
    let lastHovered: Element | null = null;
    const onOver = (event: PointerEvent) => {
      const target = (event.target as Element | null)?.closest(".button-primary") ?? null;
      if (target && target !== lastHovered) play("hover");
      lastHovered = target;
    };
    const onClick = (event: MouseEvent) => {
      if ((event.target as Element | null)?.closest("button")) play("click");
    };
    document.addEventListener("pointerover", onOver);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("click", onClick);
    };
  }, [play]);

  return (
    <FeedbackContext value={{ sound, effects, reducedMotion, setSound, setEffects, play }}>
      {children}
    </FeedbackContext>
  );
}

export function SoundToggle() {
  const { m } = useI18n();
  const { sound, setSound } = useFeedback();
  const label = sound ? m.header.soundOn : m.header.soundOff;
  const Icon = sound ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      className="icon-frame justify-start gap-2 border-0 enabled:hover:bg-night"
      title={label}
      aria-pressed={sound}
      onClick={() => setSound(!sound)}
    >
      <Icon size={18} aria-hidden="true" />
      {label}
    </button>
  );
}

export function EffectsToggle() {
  const { m } = useI18n();
  const { effects, reducedMotion, setEffects } = useFeedback();
  // Mouvements réduits demandés par le système : effets désactivés, bouton inactif.
  const active = effects && !reducedMotion;
  const label = reducedMotion
    ? m.header.effectsReduced
    : active ? m.header.effectsOn : m.header.effectsOff;
  const Icon = active ? Zap : ZapOff;
  return (
    <button
      type="button"
      className="icon-frame justify-start gap-2 border-0 enabled:hover:bg-night"
      // Nom = texte visible (WCAG 2.5.3) ; raison des mouvements réduits dans title.
      title={label}
      aria-pressed={active}
      disabled={reducedMotion}
      onClick={() => setEffects(!effects)}
    >
      <Icon size={18} aria-hidden="true" />
      {active ? m.header.effectsOn : m.header.effectsOff}
    </button>
  );
}

/** Effets autorisés pour les cartes de joueurs existantes. */
export function useEffectsEnabled(): boolean {
  const { effects, reducedMotion } = useFeedback();
  return effects && !reducedMotion;
}

export function Gadgets({ theme }: { theme: Theme | null }) {
  const { m } = useI18n();
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 inline-flex items-center gap-2 px-2 font-display text-xl font-semibold">
        <SlidersHorizontal size={18} aria-hidden="true" />{m.header.gadgets}
      </legend>
      <div className="flex flex-col items-stretch gap-1">
        <LanguageSelect />
        <ThemeSelect theme={theme} />
        <SoundToggle />
        <EffectsToggle />
      </div>
    </fieldset>
  );
}
