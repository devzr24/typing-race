import { historyPath, loginPath, racePath, roomsPath } from "@/lib/routes";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { buttonClass } from "@/components/form-field";
import { PaperCard } from "@/components/ui/paper-card";
import { TextLink } from "@/components/ui/text-link";
import { Stamp } from "@/components/ui/stamp";
import { format } from "@/i18n/format";
import { getLocale, getMessages } from "@/i18n/server";
import { prisma } from "@/lib/prisma";
import { historyPagination } from "@/lib/profile/pagination";

export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages();
  return { title: `${m.dossier.register} — ${m.app.name}` };
}

export default async function HistoryPage({ searchParams }: PageProps<"/dossier/archives">) {
  const session = await auth();
  const query = await searchParams;
  if (!session?.user.id || session.user.isGuest) redirect(loginPath(session?.user.isGuest ? undefined : historyPath(typeof query.page === "string" ? Number(query.page) || undefined : undefined)));
  const where = { userId: session.user.id };
  const [m, locale, count] = await Promise.all([
    getMessages(), getLocale(), prisma.raceResult.count({ where }),
  ]);
  const pagination = historyPagination(query.page, count);
  const results = await prisma.raceResult.findMany({
    where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: pagination.skip, take: pagination.take,
    select: { id: true, raceId: true, wpm: true, accuracy: true, rank: true, outcome: true, race: { select: { endedAt: true } } },
  });
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const integer = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
  const outcomes = { TERMINE: "finished", TEMPS_ECOULE: "timeout", ABANDON: "abandoned" } as const;
  return <main id="contenu" tabIndex={-1} className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-6 px-4 pt-4 pb-6">
    <h1 className="font-display text-2xl font-semibold">{m.dossier.register}</h1>
    <PaperCard tilt={0} className="text-paper-ink bg-[repeating-linear-gradient(to_bottom,var(--color-line)_0px,var(--color-line)_1px,transparent_1px,transparent_2rem)]">
    {!results.length ? <div className="flex flex-col items-center gap-4 py-6 text-center">
      <Image src="/characters/kei-reflexion.webp" width={160} height={160} alt="" className="object-contain" />
      <p className="font-display text-2xl font-semibold">{m.dossier.emptyArchives}</p>
      <Link href={roomsPath()} className={buttonClass}>{m.dossier.play}</Link>
    </div> : <div className="min-w-0 overflow-x-auto" tabIndex={0} role="region" aria-label={m.history.title}>
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{m.history.title}</caption>
        <thead><tr>{[m.history.date, m.race.netMpm, m.race.accuracy, m.results.rank, m.results.status].map((label) => <th key={label} scope="col" className="border-b border-paper-ink/30 p-3">{label}</th>)}</tr></thead>
        <tbody>{results.map((r, index) => <tr key={r.id}>
          <th scope="row" className="border-b border-paper-ink/30 p-3">
            <span className="mb-1 block whitespace-nowrap font-mono font-normal">{format(m.dossier.caseNumber, { number: String(count - pagination.skip - index).padStart(4, "0") })}</span>
            <TextLink href={racePath(r.raceId)} tone="paper">{date.format(r.race.endedAt)}</TextLink>
          </th>
          <td className="border-b border-paper-ink/30 p-3">{number.format(r.wpm)}</td>
          <td className="border-b border-paper-ink/30 p-3">{percent.format(r.accuracy / 100)}</td>
          <td className="border-b border-paper-ink/30 p-3"><span className="flex flex-wrap items-center gap-2">{integer.format(r.rank)}{r.rank === 1 && r.outcome === "TERMINE" ? <Stamp>{m.dossier.resolved}</Stamp> : null}</span></td>
          <td className="border-b border-paper-ink/30 p-3">{m.results.outcomes[outcomes[r.outcome]]}</td>
        </tr>)}</tbody>
      </table>
    </div>}
    </PaperCard>
    <nav aria-label={m.history.pagination} className="flex flex-wrap items-center gap-3">
      {pagination.page > 1 ? <Link href={historyPath(pagination.page - 1)} className={buttonClass}>{m.history.previous}</Link> : null}
      <span>{format(m.history.page, { page: integer.format(pagination.page), pages: integer.format(pagination.pages) })}</span>
      {pagination.page < pagination.pages ? <Link href={historyPath(pagination.page + 1)} className={buttonClass}>{m.history.next}</Link> : null}
    </nav>
  </main>;
}
