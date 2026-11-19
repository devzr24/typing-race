"use client";

import { Menu, X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { buttonClass } from "./form-field";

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
      className={`${buttonClass} order-2 min-h-11 gap-1.5 px-2 text-sm xl:hidden`}
    >
      <Icon size={18} aria-hidden="true" />
      {menuLabel}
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
      className={`${expanded ? "flex" : "hidden"} order-3 w-full flex-wrap items-center gap-2 border-t border-line pt-3 xl:order-2 xl:ml-auto xl:flex xl:w-auto xl:border-0 xl:pt-0`}
    >
      {children}
    </nav>
  </>;
}
