"use client";

import { Languages, Moon, Sun, SunMoon } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { selectClass } from "@/components/form-field";
import { setLocaleAction, setThemeAction } from "@/i18n/actions";
import { useI18n } from "@/i18n/client";
import { LOCALES, type Theme } from "@/i18n/config";

const ICON_SIZE = 18;

function submit(action: (formData: FormData) => Promise<void>, name: string, value: string) {
  const formData = new FormData();
  formData.set(name, value);
  return action(formData);
}

export function LanguageSelect() {
  const { locale, m } = useI18n();
  const [pending, startTransition] = useTransition();
  return (
    <label className="flex items-center gap-2 px-2">
      <Languages size={ICON_SIZE} aria-hidden="true" />
      <span>{m.header.language}</span>
      <select
        className={`${selectClass} ml-auto min-h-11 w-auto min-w-0`}
        value={locale}
        disabled={pending}
        onChange={(event) => {
          const value = event.target.value;
          startTransition(() => submit(setLocaleAction, "locale", value));
        }}
      >
        {LOCALES.map((l) => (
          <option key={l} value={l} lang={l} aria-label={m.header.languages[l]}>
            {m.header.languages[l]}
          </option>
        ))}
      </select>
    </label>
  );
}

const THEME_ICONS = { system: SunMoon, light: Sun, dark: Moon } as const;

export function ThemeSelect({ theme }: { theme: Theme | null }) {
  const { m } = useI18n();
  const [value, setValue] = useOptimistic<keyof typeof THEME_ICONS>(theme ?? "system");
  const [, startTransition] = useTransition();
  const Icon = THEME_ICONS[value];
  return (
    <label className="flex items-center gap-2 px-2">
      <Icon size={ICON_SIZE} aria-hidden="true" />
      <span>{m.header.theme}</span>
      <select
        className={`${selectClass} ml-auto min-h-11 w-auto min-w-0`}
        value={value}
        onChange={(event) => {
          const next = event.target.value as keyof typeof THEME_ICONS;
          // Effet immédiat sur la page ; le cookie mémorise le choix pour le prochain chargement.
          const root = document.documentElement;
          root.classList.remove("light", "dark");
          if (next !== "system") root.classList.add(next);
          startTransition(async () => {
            setValue(next);
            await submit(setThemeAction, "theme", next);
          });
        }}
      >
        <option value="system">{m.header.themeSystem}</option>
        <option value="light">{m.header.themeLight}</option>
        <option value="dark">{m.header.themeDark}</option>
      </select>
    </label>
  );
}
