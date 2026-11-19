import { historyPath, homePath, loginPath, profilePath, roomsPath } from "@/lib/routes";
import { LogOut } from "lucide-react";
import Link from "next/link";
import { auth } from "@/auth";
import { Avatar } from "@/components/avatar";
import { buttonClass } from "@/components/form-field";
import { EffectsToggle, SoundToggle } from "@/components/effects";
import { HeaderNavigation } from "@/components/header-navigation";
import { LanguageSelect, ThemeSelect } from "@/components/preferences";
import type { Theme } from "@/i18n/config";
import { getMessages } from "@/i18n/server";
import { logout } from "@/lib/auth/actions";

export async function SiteHeader({ theme }: { theme: Theme | null }) {
  const [m, session] = await Promise.all([getMessages(), auth()]);
  const user = session?.user;

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-2 gap-y-3 border-b border-line px-4 py-3">
      <Link href={homePath()} className="font-logo text-xl sm:text-2xl" aria-label={m.app.name}>
        {/* data-text : copies décalées de l'effet glitch au survol (globals.css). */}
        <span className="logo-neon" data-text={m.app.name} aria-hidden="true">
          {m.app.name}
        </span>
      </Link>
      {!user ? <Link href={loginPath()} className={`${buttonClass} order-1 ml-auto min-h-11 px-2 text-sm xl:ml-0 xl:px-4 xl:text-base`}>
        {m.header.login}
      </Link> : null}
      <HeaderNavigation label={m.header.navigation} menuLabel={m.header.menu}>
        <Link href={roomsPath()} className={buttonClass}>{m.lobby.title}</Link>
        {user && !user.isGuest ? <>
          <Link href={historyPath()} className={buttonClass}>{m.history.title}</Link>
          <Link href={profilePath()} className={buttonClass}>{m.profile.title}</Link>
        </> : null}
        <LanguageSelect />
        <ThemeSelect theme={theme} />
        <SoundToggle />
        <EffectsToggle />
        {user ? (
          <div className="flex min-w-0 items-center gap-2">
            <Avatar name={user.name ?? user.username} image={user.image} />
            <span className="break-all font-medium">{user.name ?? user.username}</span>
            {user.isGuest ? <span className="text-sm text-ink/70">{m.header.guest}</span> : null}
            <form action={logout}>
              <button type="submit" className="icon-frame" aria-label={m.header.logout} title={m.header.logout}>
                <LogOut size={18} aria-hidden="true" />
              </button>
            </form>
          </div>
        ) : null}
      </HeaderNavigation>
    </header>
  );
}
