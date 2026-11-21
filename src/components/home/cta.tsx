import Link from "next/link";
import { QuickRaceForm } from "@/app/home-actions";
import { heroButtonClass } from "@/components/form-field";
import type { Messages } from "@/i18n/messages";
import { loginPath, roomsPath } from "@/lib/routes";

export type HomeViewer = "visitor" | "guest" | "member";

/**
 * L'unique bouton principal de l'accueil. Un visiteur sans session va se connecter puis revient sur Jouer
 * (jamais d'erreur « connexion requise ») ; un invité ou un membre lance la partie rapide.
 */
export function HomeCta({ viewer, m }: { viewer: HomeViewer; m: Messages }) {
  return <div className="home-sheen min-w-0">
    {viewer === "visitor"
      ? <Link href={loginPath(roomsPath())} className={heroButtonClass}>{m.lobby.quickRace}</Link>
      : <QuickRaceForm canCreate={viewer === "member"} isGuest={viewer === "guest"} />}
  </div>;
}
