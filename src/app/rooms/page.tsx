import { auth } from "@/auth";
import { CircleAlert } from "lucide-react";
import { getMessages } from "@/i18n/server";
import { roomStore } from "@/lib/rooms/prisma-store";
import { listLobbyRooms } from "@/lib/rooms/service";
import { QuickRaceForm } from "@/app/home-actions";
import { LobbyView } from "./lobby-view";

export default async function RoomsPage({ searchParams }: PageProps<"/rooms">) {
  const [m, session, rooms, { notice }] = await Promise.all([getMessages(), auth(), listLobbyRooms(roomStore), searchParams]);
  return <main id="contenu" tabIndex={-1} className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10">
    {notice === "roomKicked" || notice === "noLongerInRoom" ? <p role="alert" className="flex items-start gap-2 text-alert"><CircleAlert size={18} className="shrink-0" aria-hidden="true" />{m.errors[notice]}</p> : null}
    <h1 className="text-2xl font-semibold">{m.lobby.title}</h1>
    <QuickRaceForm canCreate={session?.user?.isGuest === false} />
    <LobbyView initialRooms={rooms} />
  </main>;
}
