"use client";

import { ChevronDown, FolderOpen, LogIn, LogOut, Menu, Swords, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { buttonClass } from "@/components/form-field";
import { Gadgets } from "@/components/gadgets";
import { Panel } from "@/components/ui/panel";
import { useI18n } from "@/i18n/client";
import type { Theme } from "@/i18n/config";
import { logout } from "@/lib/auth/actions";
import { loginPath, profilePath, roomsPath } from "@/lib/routes";

export function NavigationLink({ href, children, matchChildren = false, className = "header-tab", onNavigate }: {
  href: string;
  children: ReactNode;
  matchChildren?: boolean;
  className?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = pathname === href || (matchChildren && pathname.startsWith(`${href}/`));
  return <Link href={href} aria-current={active ? "page" : undefined} className={className} onNavigate={onNavigate}>
    {children}
  </Link>;
}

type Account = { name: string; image?: string | null; isGuest?: boolean };
const rowClass = "header-row flex min-h-14 items-center gap-3 rounded-md px-2 text-base";

function AccountCard({ account }: { account: Account }) {
  const { m } = useI18n();
  return (
    <div className="flex items-center gap-3 rounded-md bg-night p-3">
      <Avatar name={account.name} image={account.image} />
      <div className="min-w-0 wrap-anywhere">
        <p className="font-semibold">{account.name}</p>
        {account.isGuest ? <p className="text-sm text-mist">{m.header.guest}</p> : null}
      </div>
    </div>
  );
}

function SignOut({ className = "", onSubmit }: { className?: string; onSubmit?: () => void }) {
  const { m } = useI18n();
  return (
    <form action={logout} onSubmit={onSubmit} className={`border-t border-line pt-3 ${className}`}>
      <button type="submit" className={`${buttonClass} w-full gap-2`}>
        <LogOut size={18} aria-hidden="true" />{m.header.logout}
      </button>
    </form>
  );
}

export function HeaderNavigation({ account, theme }: { account: Account | null; theme: Theme | null }) {
  const { m } = useI18n();
  const popoverId = useId();
  const drawerId = useId();
  const popover = useRef<HTMLDivElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const canViewFile = account && !account.isGuest;

  useEffect(() => {
    const desktop = matchMedia("(min-width: 48rem)");
    const closeInactivePanel = () => {
      if (desktop.matches) drawer.current?.close();
      else popover.current?.hidePopover();
    };
    desktop.addEventListener("change", closeInactivePanel);
    return () => desktop.removeEventListener("change", closeInactivePanel);
  }, []);

  const closeDrawer = () => drawer.current?.close();

  return <>
    <nav aria-label={m.header.navigation} className="hidden items-center gap-4 md:flex">
      <NavigationLink href={roomsPath()} matchChildren>{m.header.play}</NavigationLink>
      {canViewFile ? <NavigationLink href={profilePath()} matchChildren>{m.header.file}</NavigationLink> : null}
    </nav>
    <div className="hidden min-w-0 max-w-full justify-self-end md:block">
      {account ? <>
        <button type="button" popoverTarget={popoverId} className="icon-frame max-w-full gap-2 hover:bg-card">
          <Avatar name={account.name} image={account.image} />
          <span className="truncate text-sm font-semibold">{account.name}</span>
          <ChevronDown size={16} aria-hidden="true" className="shrink-0" />
        </button>
        <div ref={popover} id={popoverId} popover="auto" tabIndex={-1} className="header-popover"
          role="region" aria-label={m.header.accountMenu} onToggle={(event) => {
            if (event.target === event.currentTarget && event.currentTarget.matches(":popover-open")) {
              event.currentTarget.focus();
            }
          }}
        >
          <Panel className="flex flex-col gap-3 sm:p-4">
            <AccountCard account={account} />
            {canViewFile ? (
              <NavigationLink href={profilePath()} matchChildren className={rowClass} onNavigate={() => popover.current?.hidePopover()}>
                <FolderOpen size={20} aria-hidden="true" />{m.header.file}
              </NavigationLink>
            ) : null}
            <Gadgets theme={theme} />
            <SignOut />
          </Panel>
        </div>
      </> : <Link href={loginPath()} className={buttonClass}>{m.header.login}</Link>}
    </div>

    <button type="button" className="icon-frame gap-2 hover:bg-card md:hidden" aria-label={m.header.menu}
      aria-haspopup="dialog" aria-controls={drawerId} aria-expanded={drawerOpen} onClick={(event) => {
        // Certains navigateurs ne focalisent pas les boutons au clic.
        event.currentTarget.focus();
        drawer.current?.showModal();
        setDrawerOpen(true);
      }}
    >
      {account ? <Avatar name={account.name} image={account.image} /> : <>
        <Menu size={20} aria-hidden="true" />{m.header.menu}
      </>}
    </button>
    <dialog ref={drawer} id={drawerId} aria-label={m.header.menu} className="header-drawer"
      onClose={() => setDrawerOpen(drawer.current?.open ?? false)} onClick={(event) => {
        if (event.target === event.currentTarget) closeDrawer();
      }}
    >
      <Panel className="flex min-h-full flex-col gap-4 rounded-none border-0">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold">{m.header.menu}</h2>
          <button type="button" className="icon-frame" aria-label={m.header.closeMenu} onClick={closeDrawer}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {account ? <AccountCard account={account} /> : null}
        <nav aria-label={m.header.navigation}>
          <NavigationLink href={roomsPath()} matchChildren className={rowClass} onNavigate={closeDrawer}>
            <Swords size={20} aria-hidden="true" />{m.header.play}
          </NavigationLink>
          {canViewFile ? (
            <NavigationLink href={profilePath()} matchChildren className={rowClass} onNavigate={closeDrawer}>
              <FolderOpen size={20} aria-hidden="true" />{m.header.file}
            </NavigationLink>
          ) : null}
          {!account ? <Link href={loginPath()} className={rowClass} onNavigate={closeDrawer}>
            <LogIn size={20} aria-hidden="true" />{m.header.login}
          </Link> : null}
        </nav>
        <Gadgets theme={theme} />
        {account ? <SignOut className="mt-auto" onSubmit={closeDrawer} /> : null}
      </Panel>
    </dialog>
  </>;
}
