"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";

export function NavigationLink({ href, children, matchChildren = false, className }: {
  href: string;
  children: ReactNode;
  matchChildren?: boolean;
  className?: string;
}) {
  const pathname = usePathname();
  const active = pathname === href || (matchChildren && pathname.startsWith(`${href}/`));
  return <Link href={href} aria-current={active ? "page" : undefined}
    className={className ?? "inline-flex min-h-11 items-center px-2 font-display text-xl font-semibold uppercase text-mist hover:text-cyan aria-[current=page]:text-cyan aria-[current=page]:underline"}>
    {children}
  </Link>;
}

export function HeaderNavigation({ label, menuLabel, children }: {
  label: string;
  menuLabel: string;
  children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const Icon = expanded ? X : Menu;

  return <>
    <button
      ref={toggle}
      type="button"
      aria-controls="site-navigation"
      aria-expanded={expanded}
      onClick={() => setExpanded(!expanded)}
      className="icon-frame order-2 md:hidden"
    >
      <Icon size={18} aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">{menuLabel}</span>
    </button>
    <nav
      id="site-navigation"
      aria-label={label}
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a[href]")) setExpanded(false);
      }}
      onKeyDown={(event) => {
        if (!expanded || event.key !== "Escape" || !toggle.current?.getClientRects().length) return;
        if (event.target instanceof HTMLSelectElement) return;
        setExpanded(false);
        toggle.current.focus();
      }}
      className={`${expanded ? "flex" : "hidden"} order-3 w-full flex-wrap items-center gap-2 border-t border-line pt-3 md:order-2 md:ml-4 md:flex md:w-auto md:flex-1 md:border-0 md:pt-0`}
    >
      {children}
    </nav>
  </>;
}
