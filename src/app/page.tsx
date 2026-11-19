import { roomsPath } from "@/lib/routes";
import { ArrowUpRight, KeyRound, Plus } from "lucide-react";
import Link from "next/link";
import { auth } from "@/auth";
import { TypedTagline } from "@/components/effects";
import { getMessages } from "@/i18n/server";
import { CreateRoomForm, JoinRoomForm, QuickRaceForm } from "./home-actions";

export default async function Home({ searchParams }: PageProps<"/">) {
  const [m, session, { notice }] = await Promise.all([getMessages(), auth(), searchParams]);
  const canCreate = session?.user?.isGuest === false;
  return (
    <main id="contenu" tabIndex={-1} className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 sm:gap-6 sm:px-6 sm:py-8 lg:py-12">
      {notice === "roomKicked" || notice === "noLongerInRoom" ? <p role="alert" className="text-alert">{m.errors[notice]}</p> : null}
      <div className="grid overflow-hidden rounded-2xl border border-line bg-card">
        <div className="relative z-10 flex min-w-0 flex-col justify-center gap-3 p-4 sm:gap-4 sm:p-6 lg:p-10">
          <h1 className="text-[clamp(1.65rem,5vw,3.75rem)] leading-none tracking-tight">
            <span className="block">{m.home.headline}</span>
            <span className="mt-1 block text-cyan">{m.home.headlineAccent}</span>
          </h1>
          <div className="text-sm sm:text-base">
            <TypedTagline text={m.app.tagline} />
          </div>
          <div className="flex flex-wrap items-start gap-x-4 gap-y-1 sm:mt-2">
            <div className="min-w-0 grow sm:grow-0">
              <QuickRaceForm canCreate={canCreate} />
            </div>
            <Link href={roomsPath()} className="inline-flex min-h-11 items-center gap-1 rounded px-1 text-sm font-bold text-cyan hover:underline sm:text-base">
              {m.lobby.title}
              <ArrowUpRight aria-hidden="true" size={16} className="shrink-0" />
            </Link>
          </div>
        </div>
      </div>
      <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
        <section aria-labelledby="join-room-heading" className="flex min-w-0 flex-col gap-3 rounded-xl border border-line bg-card p-4 sm:p-6">
          <h2 id="join-room-heading" className="flex items-center gap-2 text-lg">
            <KeyRound aria-hidden="true" size={19} className="shrink-0 text-cyan" />
            {m.home.joinTitle}
          </h2>
          <JoinRoomForm />
        </section>
        <section aria-labelledby="create-room-heading" className="flex min-w-0 flex-col gap-3 rounded-xl border border-line bg-card p-4 sm:p-6">
          <h2 id="create-room-heading" className="flex items-center gap-2 text-lg">
            <Plus aria-hidden="true" size={19} className="shrink-0 text-cyan" />
            {m.home.createTitle}
          </h2>
          <CreateRoomForm canCreate={canCreate} />
        </section>
      </div>
    </main>
  );
}
