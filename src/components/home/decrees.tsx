import { PaperCard } from "@/components/ui/paper-card";
import { Stamp } from "@/components/ui/stamp";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import { tornEdge } from "@/lib/home/torn-edge";

/** Décrets de l'Agence : les vraies règles du jeu, sur du papier au bord déchiré. */
export function HomeDecrees({ m }: { m: Messages }) {
  return <section id="decrets" aria-labelledby="home-decrees-title" className="home-section">
    <header className="home-section-head">
      <p className="home-kicker">{m.home.decreesKicker}</p>
      <h2 id="home-decrees-title">{m.home.decreesTitle}</h2>
      <p>{m.home.decreesIntro}</p>
    </header>
    <div className="home-decree-row">
      {m.home.decrees.map((decree, index) => (
        <PaperCard key={decree.title} tilt={0} className="home-decree" style={{ clipPath: tornEdge(index) }}>
          <p className="font-mono text-sm uppercase tracking-widest">{format(m.home.decreeNumber, { number: String(index + 1).padStart(3, "0") })}</p>
          <h3>{decree.title}</h3>
          <p>{decree.text}</p>
          <Stamp className="home-decree-seal">{m.home.seal}</Stamp>
        </PaperCard>
      ))}
    </div>
  </section>;
}
