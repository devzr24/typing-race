import { randomInt } from "node:crypto";
import { PlayerCard } from "@/components/ui/player-card";
import { format } from "@/i18n/format";
import { getLocale, getMessages } from "@/i18n/server";
import { chaseTextConfig } from "@/lib/home/chase-demo";
import { loadRaceText } from "@/lib/text/load";
import { mangaFont } from "@/app/rooms/[code]/manga-font";
import { ThreadBriefingDesk } from "./briefing-desk";
import { ThreadChapter } from "./chapter";
import { ThreadChase } from "./chase-demo";
import { ThreadFaceOff } from "./face-off-demo";
import { ThreadReveal } from "./reveal-demo";

/** Texte réel de la banque du jeu, court ; null si la base est indisponible (la poursuite n'est alors pas jouable). */
async function chaseText(locale: "fr" | "en", seed: number): Promise<string | null> {
  try {
    const result = await loadRaceText(chaseTextConfig(locale === "en" ? "EN" : "FR"), seed);
    return result.ok ? result.text : null;
  } catch {
    return null;
  }
}

/** Le fil de l'affaire : quatre pièces (briefing, face-à-face, poursuite jouable, révélation) reliées par un fil lumineux. */
export async function HomeCaseThread() {
  const [m, locale] = await Promise.all([getMessages(), getLocale()]);
  const t = m.homeThread;
  const seed = randomInt(2 ** 31);
  const text = await chaseText(locale, seed);
  const piece = (number: number) => format(t.piece, { number: new Intl.NumberFormat(locale, { minimumIntegerDigits: 2 }).format(number) });
  const team = [
    { camp: "agence", name: t.kei, icon: "/characters/kei-icone.webp" },
    { camp: "agence", name: m.characters.bourdon.name, icon: "/characters/bourdon-icone.webp" },
    { camp: "cercle", name: m.characters.onyx.name, icon: "/characters/onyx-icone.webp" },
  ] as const;
  return <section id="affaire" aria-labelledby="home-thread-title" className={`${mangaFont.variable} home-thread`}>
    <div className="home-wrap">
      <div className="home-thread-line" aria-hidden="true">
        <div className="home-thread-fill" />
        <div className="home-thread-run"><div className="home-thread-dot" /></div>
      </div>
      <header className="home-thread-head">
        <p className="font-mono text-sm uppercase tracking-widest text-mist">{t.label}</p>
        <h2 id="home-thread-title" className="font-display text-5xl font-extrabold uppercase sm:text-6xl">{t.title}</h2>
        <p className="max-w-[52ch] text-mist">{t.intro}</p>
      </header>

      <ThreadChapter labelledBy="thread-briefing">
        <div className="home-split">
          <div className="home-chapter-text">
            <span className="home-chip">{piece(1)}</span>
            <h3 id="thread-briefing" className="home-chapter-title">{t.briefing.title}</h3>
            <p>{format(t.briefing.textOne, {})}</p>
            <p>{t.briefing.textTwo}</p>
            <ul aria-label={t.briefing.team} className="mt-2 grid gap-3 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
              {team.map((player) => <li key={player.name}>
                <PlayerCard camp={player.camp} campLabel={t.camps[player.camp]} name={player.name} icon={player.icon} />
              </li>)}
            </ul>
          </div>
          <ThreadBriefingDesk />
        </div>
      </ThreadChapter>

      <ThreadChapter labelledBy="thread-face-off">
        <div className="home-chapter-text">
          <span className="home-chip">{piece(2)}</span>
          <h3 id="thread-face-off" className="home-chapter-title">{t.faceOff.title}</h3>
          <p>{t.faceOff.text}</p>
        </div>
        <ThreadFaceOff />
      </ThreadChapter>

      <ThreadChapter labelledBy="thread-chase">
        <div className="home-chapter-text">
          <span className="home-chip">{piece(3)}</span>
          <h3 id="thread-chase" className="home-chapter-title">{t.chase.title}</h3>
          <p>{t.chase.text}</p>
        </div>
        <ThreadChase text={text} seed={seed} />
      </ThreadChapter>

      <ThreadChapter labelledBy="thread-reveal">
        <div className="home-split">
          <div className="home-chapter-text">
            <span className="home-chip">{piece(4)}</span>
            <h3 id="thread-reveal" className="home-chapter-title">{t.reveal.title}</h3>
            <p>{t.reveal.text}</p>
          </div>
          <ThreadReveal />
        </div>
      </ThreadChapter>
    </div>
  </section>;
}
