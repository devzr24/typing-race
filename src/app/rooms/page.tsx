import { Suspense } from "react";
import { auth } from "@/auth";
import { Panel } from "@/components/ui/panel";
import { Banner } from "@/components/ui/banner";
import { getMessages } from "@/i18n/server";
import { roomStore } from "@/lib/rooms/prisma-store";
import { listLobbyRooms } from "@/lib/rooms/service";
import { CreateRoomForm, JoinRoomForm, QuickRaceForm } from "@/app/home-actions";
import { LobbyView } from "./lobby-view";

export default async function RoomsPage({ searchParams }: PageProps<"/rooms">) {
  const [m, session, rooms, { notice }] = await Promise.all([getMessages(), auth(), listLobbyRooms(roomStore), searchParams]);
  return <main id="contenu" tabIndex={-1} className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10">
    {notice === "roomKicked" || notice === "noLongerInRoom" ? <Banner variant="error">{m.errors[notice]}</Banner> : null}
    <h1 className="text-3xl font-semibold">{m.lobby.playTitle}</h1>
    <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <Panel className="flex flex-col gap-6 self-start">
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">{m.lobby.quickTitle}</h2>
          <QuickRaceForm canCreate={session?.user?.isGuest === false} isGuest={session?.user?.isGuest === true} />
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">{m.home.joinLabel}</h2>
          <JoinRoomForm />
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">{m.home.createRoom}</h2>
          <CreateRoomForm canCreate={session?.user?.isGuest === false} isGuest={session?.user?.isGuest === true} />
        </section>
      </Panel>
      <section className="flex min-w-0 flex-col gap-5">
        <h2 className="text-2xl font-semibold">{m.lobby.title}</h2>
        <Suspense><LobbyView initialRooms={rooms} /></Suspense>
      </section>
    </div>
  </main>;
}
