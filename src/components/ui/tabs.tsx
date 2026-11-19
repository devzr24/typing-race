"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { nextTabIndex } from "./tab-navigation";

type Tab = { value: string; label: string; content: ReactNode };

export function Tabs({ label, items, defaultValue }: { label: string; items: Tab[]; defaultValue?: string }) {
  const id = useId();
  const [value, setValue] = useState(defaultValue ?? items[0]?.value);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const selected = items.some((item) => item.value === value) ? value : items[0]?.value;

  return <div className="min-w-0">
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-1">
      {items.map((item, index) => <button
        key={item.value}
        ref={(button) => { buttons.current[index] = button; }}
        type="button"
        role="tab"
        id={`${id}-tab-${index}`}
        aria-controls={`${id}-panel-${index}`}
        aria-selected={item.value === selected}
        tabIndex={item.value === selected ? 0 : -1}
        className="dossier-tab max-w-full break-words"
        onClick={() => setValue(item.value)}
        onKeyDown={(event) => {
          const next = nextTabIndex(event.key, index, items.length);
          if (next === null) return;
          event.preventDefault();
          setValue(items[next].value);
          buttons.current[next]?.focus();
        }}
      >{item.label}</button>)}
    </div>
    {items.map((item, index) => <div
      key={item.value}
      role="tabpanel"
      id={`${id}-panel-${index}`}
      aria-labelledby={`${id}-tab-${index}`}
      hidden={item.value !== selected}
      tabIndex={0}
      className="bg-paper p-4 text-paper-ink"
    >{item.content}</div>)}
  </div>;
}
