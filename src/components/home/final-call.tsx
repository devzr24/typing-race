import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import { HomeCta, type HomeViewer } from "./cta";

/** Appel final : la prochaine affaire attend un agent, avec le même bouton principal que le héros. */
export function HomeFinalCall({ m, viewer, caseNumber }: { m: Messages; viewer: HomeViewer; caseNumber: string | null }) {
  return <section aria-labelledby="home-final-title" className="home-section home-final">
    <p className="home-kicker">{m.home.finalKicker}</p>
    <h2 id="home-final-title" className="home-final-title">
      {caseNumber ? format(m.home.finalCase, { number: caseNumber }) : m.home.finalNoCase}<br />
      {m.home.finalWaits} <span>{m.home.finalAgent}</span>
    </h2>
    <div className="home-final-row"><HomeCta viewer={viewer} m={m} /></div>
  </section>;
}
