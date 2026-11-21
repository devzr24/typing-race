import { cookies } from "next/headers";
import { HomeCaseThread } from "@/components/home/case-thread";
import type { HomeViewer } from "@/components/home/cta";
import { DispatchTicker } from "@/components/home/dispatch-ticker";
import { HomeDecrees } from "@/components/home/decrees";
import { HomeDetective } from "@/components/home/home-detective";
import { HomeFinalCall } from "@/components/home/final-call";
import { HomeHero } from "@/components/home/hero";
import { OpeningScreen } from "@/components/home/opening-screen";
import { SuspectsFile } from "@/components/home/suspects-file";
import { format } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import { getRenderSession } from "@/lib/auth/render-session";
import { readCounters } from "@/lib/home/counters";
import { OPENING_COOKIE } from "@/lib/home/opening";
import { readHomeCases } from "@/lib/home/read";
import { suspects } from "@/lib/home/suspects";
import { prisma } from "@/lib/prisma";

export default async function Home() {
  const [m, session, store, counters, { caseNumber, dispatches }] = await Promise.all([
    getMessages(), getRenderSession(), cookies(), readCounters(), readHomeCases(),
  ]);
  const viewer: HomeViewer = !session?.user ? "visitor" : session.user.isGuest ? "guest" : "member";
  // Premier accueil du membre ou non : base indisponible → mot d'accueil sans « bon retour ».
  const hasRaced = viewer === "member" && session?.user?.id ? await prisma.raceResult.findFirst({
    where: { userId: session.user.id }, select: { id: true },
  }).then((result) => result !== null).catch((error: unknown) => {
    console.error("Lecture des courses de l'accueil impossible", error);
    return true;
  }) : false;
  const welcome = viewer === "member"
    ? format(hasRaced ? m.home.welcome : m.home.welcomeNew, { name: session?.user?.name ?? m.home.detective })
    : null;
  return (
    <main id="contenu" tabIndex={-1} className="home-page">
      {store.has(OPENING_COOKIE) ? null : <OpeningScreen caseNumber={caseNumber} />}
      <HomeHero m={m} viewer={viewer} welcome={welcome} caseNumber={caseNumber} counters={counters} />
      <DispatchTicker dispatches={dispatches} />
      <HomeCaseThread />
      <section id="suspects" aria-labelledby="home-suspects-title" className="home-section">
        <header className="home-section-head">
          <p className="home-kicker">{m.home.suspectsKicker}</p>
          <h2 id="home-suspects-title">{m.home.suspectsTitle}</h2>
          <p>{m.home.suspectsIntro}</p>
        </header>
        <SuspectsFile suspects={suspects()} />
      </section>
      <HomeDetective />
      <HomeDecrees m={m} />
      <HomeFinalCall m={m} viewer={viewer} caseNumber={caseNumber} />
    </main>
  );
}
