import Image from "next/image";
import Link from "next/link";
import { HeaderNavigation } from "@/components/header-navigation";
import type { Theme } from "@/i18n/config";
import { getMessages } from "@/i18n/server";
import { getRenderSession } from "@/lib/auth/render-session";
import { homePath } from "@/lib/routes";

export async function SiteHeader({ theme }: { theme: Theme | null }) {
  const [m, session] = await Promise.all([getMessages(), getRenderSession()]);
  const user = session?.user;

  return (
    <header className="flex items-center justify-between gap-4 border-b border-cyan px-4 py-3 md:sticky md:top-0 md:z-40 md:bg-night/85 md:backdrop-blur-sm">
      <Link href={homePath()} className="inline-flex min-h-11 shrink-0 items-center gap-2 font-logo text-2xl font-extrabold uppercase" aria-label={m.app.name}>
        <Image src="/characters/kei-icone.webp" width={40} height={40} alt="" />
        <span>{m.app.name.slice(0, 3)}<span className="text-cyan">{m.app.name.slice(3)}</span></span>
      </Link>
      <HeaderNavigation theme={theme} account={user ? {
        name: user.name ?? user.username,
        image: user.image,
        isGuest: user.isGuest,
      } : null} />
    </header>
  );
}
