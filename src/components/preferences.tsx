"use client";

import { Check, ChevronDown, Languages, Moon, Sun, SunMoon } from "lucide-react";
import { useId, useOptimistic, useRef, useTransition, type ReactNode } from "react";
import { nextTabIndex } from "@/components/ui/tab-navigation";
import { setLocaleAction, setThemeAction } from "@/i18n/actions";
import { useI18n } from "@/i18n/client";
import { LOCALES, type Theme } from "@/i18n/config";

const ICON_SIZE = 18;

function submit(action: (formData: FormData) => Promise<void>, name: string, value: string) {
  const formData = new FormData();
  formData.set(name, value);
  return action(formData);
}

function PreferencePicker<Value extends string>({
  icon, label, options, value, pending = false, onSelect,
}: {
  icon: ReactNode;
  label: string;
  options: readonly { value: Value; label: string; lang?: string }[];
  value: Value;
  pending?: boolean;
  onSelect: (next: Value) => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const selected = options.find((option) => option.value === value);
  return (
    <div className="flex items-center gap-2 px-2">
      {icon}
      <span id={labelId}>{label}</span>
      <button ref={trigger} type="button" popoverTarget={id} aria-labelledby={`${labelId} ${valueId}`} aria-disabled={pending || undefined}
        className="ml-auto inline-flex min-h-11 min-w-28 items-center justify-between gap-2 rounded-md border border-mist bg-night px-2 text-sm aria-disabled:opacity-50"
        onClick={(event) => { if (pending) event.preventDefault(); }}
      >
        <span id={valueId} lang={selected?.lang}>{selected?.label}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      <div id={id} popover="auto" role="group" aria-labelledby={labelId} className="header-preference-popover"
        onToggle={(event) => {
          if (event.currentTarget.matches(":popover-open")) {
            event.currentTarget.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.currentTarget.hidePopover();
            trigger.current?.focus();
            return;
          }
          const key = event.key === "ArrowDown" ? "ArrowRight" : event.key === "ArrowUp" ? "ArrowLeft" : event.key;
          const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
          const next = nextTabIndex(key, buttons.findIndex((button) => button === event.target), buttons.length);
          if (next === null) return;
          event.preventDefault();
          buttons[next]?.focus();
        }}
      >
        {options.map((option) => (
          <button key={option.value} type="button" lang={option.lang} aria-pressed={value === option.value}
            className="header-preference-option"
            onClick={(event) => {
              event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
              trigger.current?.focus();
              if (option.value !== value) onSelect(option.value);
            }}
          >
            {option.label}
            {value === option.value ? <Check size={16} aria-hidden="true" /> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

export function LanguageSelect() {
  const { locale, m } = useI18n();
  const [pending, startTransition] = useTransition();
  return (
    <PreferencePicker icon={<Languages size={ICON_SIZE} aria-hidden="true" />} label={m.header.language}
      value={locale} options={LOCALES.map((lang) => ({ value: lang, label: m.header.languages[lang], lang }))}
      pending={pending} onSelect={(next) => startTransition(() => submit(setLocaleAction, "locale", next))}
    />
  );
}

const THEME_ICONS = { system: SunMoon, light: Sun, dark: Moon } as const;

export function ThemeSelect({ theme }: { theme: Theme | null }) {
  const { m } = useI18n();
  const [value, setValue] = useOptimistic<keyof typeof THEME_ICONS>(theme ?? "system");
  const [, startTransition] = useTransition();
  const Icon = THEME_ICONS[value];
  return (
    <PreferencePicker icon={<Icon size={ICON_SIZE} aria-hidden="true" />} label={m.header.theme}
      value={value} options={[
        { value: "system", label: m.header.themeSystem },
        { value: "light", label: m.header.themeLight },
        { value: "dark", label: m.header.themeDark },
      ]} onSelect={(next) => {
        // Effet immédiat sur la page ; le cookie mémorise le choix pour le prochain chargement.
        const root = document.documentElement;
        root.classList.remove("light", "dark");
        if (next !== "system") root.classList.add(next);
        startTransition(async () => {
          setValue(next);
          await submit(setThemeAction, "theme", next);
        });
      }}
    />
  );
}
