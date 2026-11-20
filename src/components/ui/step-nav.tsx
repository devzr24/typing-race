"use client";

import type { MouseEvent } from "react";

export function StepNav({ label, items, active, onNavigate }: {
  label: string;
  items: { value: string; label: string; number: string }[];
  active: string;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return <nav aria-label={label}>
    <ol className="flex flex-wrap gap-1">
      {items.map((item) => <li key={item.value} className="min-w-0 max-w-full">
        <a href={`?etape=${item.value}`} className="dossier-tab inline-flex max-w-full items-center gap-2 break-words"
          aria-current={item.value === active ? "page" : undefined} onClick={onNavigate}>
          <span>{item.number}</span>{" "}<span>{item.label}</span>
        </a>
      </li>)}
    </ol>
  </nav>;
}
