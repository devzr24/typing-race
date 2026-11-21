import { DetectiveCard, type DetectiveCardData } from "@/components/detective-card";
import { TextLink } from "@/components/ui/text-link";
import { getLocale, getMessages } from "@/i18n/server";
import { getRenderSession } from "@/lib/auth/render-session";
import { prisma } from "@/lib/prisma";
import { detectiveGrade, GRADES, type GradeId } from "@/lib/profile/grade";
import { profileStats } from "@/lib/profile/stats";
import { profilePath } from "@/lib/routes";

/** Vrai profil du membre connecté, calculé comme au Dossier ; null (carte « Exemple ») sinon ou si la base est indisponible. */
async function memberCard(locale: string): Promise<DetectiveCardData | null> {
  const session = await getRenderSession();
  if (!session?.user.id || session.user.isGuest) return null;
  try {
    const [user, results] = await Promise.all([
      prisma.user.findUnique({ where: { id: session.user.id } }),
      prisma.raceResult.findMany({
        where: { userId: session.user.id },
        select: { wpm: true, accuracy: true, rank: true, outcome: true },
      }),
    ]);
    if (!user) return null;
    const stats = profileStats(results);
    return {
      name: user.name ?? user.username,
      image: user.image,
      agentNumber: `AG-${user.id.slice(0, 6).toUpperCase()}`,
      joined: new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(user.createdAt),
      grade: detectiveGrade(stats.bestWpm).grade,
      bestWpm: stats.bestWpm,
      accuracy: stats.averageAccuracy,
      wins: stats.wins,
    };
  } catch {
    return null;
  }
}

/** Carte de détective de l'accueil : vrai profil si connecté, carte « Exemple » sinon. */
export async function HomeDetective() {
  const [m, locale] = await Promise.all([getMessages(), getLocale()]);
  const t = m.homeThread.detective;
  const data = await memberCard(locale);
  const grade: GradeId = data?.grade ?? "inspecteur";
  const gradeIndex = GRADES.findIndex((step) => step.id === grade);
  return <section aria-labelledby="home-detective-title" className="home-badge">
    <div className="home-wrap home-badge-grid">
      <div className="grid gap-4">
        <p className="font-mono text-sm uppercase tracking-widest text-mist">{t.label}</p>
        <h2 id="home-detective-title" className="font-display text-5xl font-extrabold uppercase sm:text-6xl">{t.title}</h2>
        <p className="max-w-[44ch] text-mist">{t.text}</p>
        <p className="max-w-[44ch] text-mist">{data ? t.member : t.example}</p>
        <ol aria-label={t.ladder} className="home-ranks">
          {GRADES.map((step, index) => <li key={step.id} aria-current={step.id === grade ? "step" : undefined} data-reached={index <= gradeIndex || undefined}>
            <span aria-hidden="true" className="home-rank-bar" />
            <span className={step.id === grade ? "font-semibold text-cyan" : "text-mist"}>
              {m.dossier.grades[step.id]}
              {step.id === grade ? <span className="sr-only"> — {m.dossier.current}</span> : null}
            </span>
          </li>)}
        </ol>
        {data ? <div><TextLink href={profilePath()}>{t.open}</TextLink></div> : null}
      </div>
      {data ? <DetectiveCard data={data} /> : <DetectiveCard variant="example" />}
    </div>
  </section>;
}
