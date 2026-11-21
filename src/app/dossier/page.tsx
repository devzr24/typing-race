import { loginPath, profilePath } from "@/lib/routes";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { auth } from "@/auth";
import { Panel } from "@/components/ui/panel";
import { PaperCard } from "@/components/ui/paper-card";
import { KeiBubble } from "@/components/ui/kei-bubble";
import { format } from "@/i18n/format";
import { getLocale, getMessages } from "@/i18n/server";
import { prisma } from "@/lib/prisma";
import { profileStats } from "@/lib/profile/stats";
import { detectiveGrade, gradeProgress, GRADES } from "@/lib/profile/grade";
import { chartScales } from "@/lib/race/results-visuals";
import { EditableDetectiveCard } from "./profile-forms";

export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages();
  return { title: `${m.dossier.title} — ${m.app.name}` };
}

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user.id || session.user.isGuest) redirect(loginPath(profilePath()));
  const [m, locale, user, results] = await Promise.all([
    getMessages(), getLocale(),
    prisma.user.findUniqueOrThrow({ where: { id: session.user.id } }),
    prisma.raceResult.findMany({
      where: { userId: session.user.id }, orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true, wpm: true, accuracy: true, rank: true, outcome: true, race: { select: { endedAt: true } } },
    }),
  ]);
  const stats = profileStats(results);
  const { grade, next } = detectiveGrade(stats.bestWpm);
  const gradeIndex = GRADES.findIndex((step) => step.id === grade);
  const progress = Math.floor(gradeProgress(stats.bestWpm) * 100);
  const finished = results.filter((r) => r.outcome === "TERMINE");
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const integer = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
  const start = finished[0]?.race.endedAt.getTime() ?? 0;
  const series = finished.map((r) => ({ t: r.race.endedAt.getTime() - start, mpm: r.wpm }));
  const scales = chartScales([{ series, elapsedMs: series.at(-1)?.t, netMpm: stats.bestWpm }]);
  const values = [
    [m.profile.bestWpm, number.format(stats.bestWpm)], [m.profile.averageWpm, number.format(stats.averageWpm)],
    [m.profile.averageAccuracy, percent.format(stats.averageAccuracy / 100)],
    [m.profile.count, integer.format(stats.count)], [m.profile.wins, integer.format(stats.wins)],
  ];
  return <main id="contenu" tabIndex={-1} className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-6 px-4 pt-4 pb-6">
    <h1 className="font-display text-2xl font-semibold">{m.dossier.title}</h1>
    <EditableDetectiveCard data={{
      name: user.name ?? user.username,
      image: user.image,
      agentNumber: `AG-${user.id.slice(0, 6).toUpperCase()}`,
      joined: new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(user.createdAt),
      grade,
      bestWpm: stats.bestWpm,
      accuracy: stats.averageAccuracy,
      wins: stats.wins,
    }} />
    <section aria-labelledby="grade-ladder" className="space-y-4">
      <h2 id="grade-ladder" className="font-display text-2xl font-semibold">{m.dossier.ladder}</h2>
      <ol className="grid gap-2 sm:grid-cols-5">{GRADES.map((step, index) => <li key={step.id} aria-current={step.id === grade ? "step" : undefined}
        className={`flex min-w-0 items-center gap-3 border p-3 sm:flex-col sm:items-start ${step.id === grade ? "border-2 border-cyan bg-card text-ink" : index < gradeIndex ? "border-mist text-ink" : "border-line text-mist"}`}>
        {index <= gradeIndex ? <Check size={20} aria-hidden="true" className="shrink-0" /> : null}
        <div className="min-w-0 break-words">
          <p className="font-display text-xl font-semibold">{m.dossier.grades[step.id]}{index <= gradeIndex ? <span className="sr-only"> — {m.dossier.reached}</span> : null}</p>
          <p className="font-mono text-sm">{format(m.dossier.threshold, { mpm: integer.format(step.minWpm) })}</p>
          {step.id === grade ? <p className="text-sm font-semibold">{m.dossier.current}</p> : null}
        </div>
      </li>)}</ol>
      <p id="grade-progress-label" className="text-sm">{next ? format(m.dossier.nextGrade, { grade: m.dossier.grades[next.grade], mpm: integer.format(next.minWpm) }) : m.dossier.maxGrade}</p>
      <div role="progressbar" aria-label={next ? format(m.dossier.progress, { grade: m.dossier.grades[next.grade] }) : m.dossier.maxGrade}
        aria-describedby="grade-progress-label" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}
        className="grid grid-cols-5 gap-2">
        {GRADES.map((step, index) => {
          const fill = index <= gradeIndex ? 100 : index === gradeIndex + 1 ? progress : 0;
          return <div key={step.id} className="detective-progress h-3 overflow-hidden bg-line">
            <div style={{ width: `${fill}%` }} className="detective-progress h-full bg-cyan" />
          </div>;
        })}
      </div>
    </section>
    <section aria-labelledby="profile-stats" className="space-y-3">
      <h2 id="profile-stats" className="font-display text-2xl font-semibold">{m.dossier.stats}</h2>
      <dl className="grid grid-cols-2 gap-4 px-1 py-2 sm:grid-cols-5">{values.map(([label, value], index) => <PaperCard key={label} tilt={index % 2 ? 1 : -1}
        data-evidence={format(m.dossier.evidence, { number: integer.format(index + 1) })}
        className="break-words border-t-2 border-paper-ink/30 before:mb-3 before:block before:font-mono before:text-sm before:content-[attr(data-evidence)]">
        <dt className="text-sm">{label}</dt>
        <dd className="mt-1 font-display text-3xl font-extrabold tabular-nums">{value}</dd>
      </PaperCard>)}</dl>
    </section>
    <KeiBubble label={m.dossier.kei}>{results.length ? m.dossier.comments[grade] : m.dossier.noCases}</KeiBubble>
    <Panel>
    <figure aria-labelledby="profile-chart">
      <figcaption id="profile-chart" className="font-display text-xl font-semibold">{m.profile.chart}</figcaption>
      {finished.length ? <svg viewBox="0 0 720 300" role="img" aria-labelledby="profile-chart-title profile-chart-desc" className="w-full text-mist">
        <title id="profile-chart-title">{m.profile.chart}</title>
        <desc id="profile-chart-desc">{m.profile.chartSummary}</desc>
        {[0, 1, 2, 3, 4].map((tick) => <g key={tick} className="font-mono text-sm">
          <path d={`M60 ${240 - tick * 50}H660`} className="stroke-line" fill="none" />
          <text x="52" y={244 - tick * 50} textAnchor="end" fill="currentColor">{number.format(scales.maxMpm * tick / 4)}</text>
        </g>)}
        <path d="M60 40V240H660" stroke="currentColor" fill="none" />
        <text x="60" y="22" fill="currentColor" className="text-sm">{m.race.mpm}</text>
        <text x="60" y="270" fill="currentColor" className="text-sm">{date.format(finished[0].race.endedAt)}</text>
        <text x="660" y="290" textAnchor="end" fill="currentColor" className="text-sm">{date.format(finished.at(-1)!.race.endedAt)}</text>
        <polyline points={series.map((p) => `${scales.x(p.t)},${scales.y(p.mpm)}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" className="text-cyan" />
        {series.map((p, index) => <circle key={finished[index].id} cx={scales.x(p.t)} cy={scales.y(p.mpm)} r="3" fill="currentColor" className="text-cyan">
          <title>{format(m.profile.point, { date: date.format(finished[index].race.endedAt), mpm: number.format(p.mpm) })}</title>
        </circle>)}
      </svg> : <p className="text-mist">{m.profile.empty}</p>}
    </figure>
    </Panel>
  </main>;
}
