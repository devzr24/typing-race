import { homePath, loginPath, profilePath, roomsPath } from "@/lib/routes";
import { LogOut } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { auth } from "@/auth";
import { Avatar } from "@/components/avatar";
import { buttonClass } from "@/components/form-field";
import { Gadgets } from "@/components/gadgets";
import { HeaderNavigation, NavigationLink } from "@/components/header-navigation";
import { LanguageSelect } from "@/components/preferences";
import type { Theme } from "@/i18n/config";
import { getMessages } from "@/i18n/server";
import { logout } from "@/lib/auth/actions";

export async function SiteHeader({ theme }: { theme: Theme | null }) {
  const [m, session] = await Promise.all([getMessages(), auth()]);
  const user = session?.user;

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-2 gap-y-3 border-b border-cyan px-4 py-3">
      <Link href={homePath()} className="inline-flex shrink-0 items-center gap-2 font-logo text-2xl font-extrabold uppercase" aria-label={m.app.name}>
        <Image src="/characters/kei-icone.webp" width={40} height={40} alt="" />
        <span>{m.app.name.slice(0, 3)}<span className="text-cyan">{m.app.name.slice(3)}</span></span>
      </Link>
      {!user ? <Link href={loginPath()} className={`${buttonClass} order-1 ml-auto xl:hidden`}>
        {m.header.login}
      </Link> : null}
      <HeaderNavigation label={m.header.navigation} menuLabel={m.header.menu}>
        <NavigationLink href={roomsPath()} matchChildren>{m.header.play}</NavigationLink>
        {user && !user.isGuest ? <NavigationLink href={profilePath()} matchChildren>{m.header.file}</NavigationLink> : null}
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2 xl:ml-auto xl:w-auto">
          <LanguageSelect />
          <Gadgets theme={theme} />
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
          ) : <Link href={loginPath()} className={`${buttonClass} hidden xl:inline-flex`}>{m.header.login}</Link>}
        </div>
      </HeaderNavigation>
    </header>
  );
}
