import { profilePath } from "@/lib/routes";
import { KeyRound, Plus } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { auth } from "@/auth";
import { KeiBubble } from "@/components/ui/kei-bubble";
import { PaperCard } from "@/components/ui/paper-card";
import { Panel } from "@/components/ui/panel";
import { Stamp } from "@/components/ui/stamp";
import { format } from "@/i18n/format";
import { getLocale, getMessages } from "@/i18n/server";
import { prisma } from "@/lib/prisma";
import { profileStats } from "@/lib/profile/stats";
import { CreateRoomForm, JoinRoomForm, QuickRaceForm } from "./home-actions";

export default async function Home() {
  const [m, session, locale] = await Promise.all([getMessages(), auth(), getLocale()]);
  const canCreate = session?.user?.isGuest === false;
  // Le record est un bonus : base indisponible → accueil affiché sans record plutôt qu'en erreur.
  const records = canCreate && session.user.id ? await prisma.raceResult.findMany({
    where: { userId: session.user.id, outcome: "TERMINE" },
    orderBy: [{ wpm: "desc" }, { createdAt: "desc" }], take: 1,
    select: { wpm: true, accuracy: true, rank: true, outcome: true },
  }).catch((error: unknown) => {
    console.error("Lecture du record de l'accueil impossible", error);
    return [];
  }) : [];
  const hasRaced = canCreate && session.user.id ? await prisma.raceResult.findFirst({
    where: { userId: session.user.id }, select: { id: true },
  }).then((result) => result !== null).catch((error: unknown) => {
    console.error("Lecture des courses de l'accueil impossible", error);
    return true;
  }) : false;
  return (
    <main id="contenu" tabIndex={-1} className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 sm:gap-6 sm:px-6 sm:py-8 lg:py-12">
      <div className="grid overflow-hidden rounded-xl border border-line bg-card md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <div className="relative z-10 flex min-w-0 flex-col justify-center gap-3 p-4 sm:gap-4 sm:p-6 lg:p-10">
          <p className="text-sm font-semibold uppercase tracking-widest text-cyan">{m.home.agency}</p>
          <h1 className="break-words text-4xl leading-none tracking-tight sm:text-6xl">
            <span className="block">{canCreate ? format(hasRaced ? m.home.welcome : m.home.welcomeNew, { name: session.user.name ?? m.home.detective }) : m.home.headline}</span>
            <span className="mt-1 block text-cyan">{m.home.headlineAccent}</span>
          </h1>
          <div className="text-sm sm:text-base">
            <p>{m.app.tagline}</p>
          </div>
          <div className="flex flex-wrap items-start gap-x-4 gap-y-1 sm:mt-2">
            <div className="min-w-0 grow sm:grow-0">
              <QuickRaceForm canCreate={canCreate} isGuest={session?.user?.isGuest === true} />
            </div>
          </div>
        </div>
        <div className="flex min-w-0 flex-col justify-end gap-4 p-4 sm:p-6">
          {canCreate ? <PaperCard tilt={0} className="flex flex-col gap-3">
            <Stamp>{m.home.recordTitle}</Stamp>
            {records.length ? <p className="font-display text-4xl font-extrabold">{format(m.home.record, { mpm: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(profileStats(records).bestWpm) })}</p> : <p>{m.home.noRecord}</p>}
            <Link href={profilePath()} className="min-h-11 py-2 underline">{m.header.file}</Link>
          </PaperCard> : <Image src="/characters/kei-neutre.webp" alt="" width={256} height={256} className="mx-auto h-auto w-40 max-w-full md:w-64" priority />}
          <KeiBubble label={m.home.kei}>{canCreate ? m.home.memberHint : m.home.visitorHint}</KeiBubble>
        </div>
      </div>
      <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
        <Panel role="region" aria-labelledby="join-room-heading" className="flex flex-col gap-4">
          <h2 id="join-room-heading" className="flex items-center gap-2 text-2xl">
            <KeyRound aria-hidden="true" size={20} className="shrink-0" />
            {m.home.joinTitle}
          </h2>
          <JoinRoomForm />
        </Panel>
        <Panel role="region" aria-labelledby="create-room-heading" className="flex flex-col gap-4 self-start">
          <h2 id="create-room-heading" className="flex items-center gap-2 text-2xl">
            <Plus aria-hidden="true" size={20} className="shrink-0" />
            {m.home.createTitle}
          </h2>
          <CreateRoomForm canCreate={canCreate} isGuest={session?.user?.isGuest === true} />
        </Panel>
      </div>
    </main>
  );
}
