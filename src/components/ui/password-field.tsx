"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { FormField } from "@/components/form-field";
import { useI18n } from "@/i18n/client";

export function PasswordField({ className, disabled, ...props }: Omit<ComponentProps<typeof FormField>, "type">) {
  const { m } = useI18n();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="relative">
      <FormField {...props} disabled={disabled} type={visible ? "text" : "password"} className={`min-h-11 w-full pr-14 ${className ?? ""}`} />
      <button
        type="button"
        aria-label={m.login.showPassword}
        aria-pressed={visible}
        disabled={disabled}
        onClick={() => setVisible((value) => !value)}
        className="absolute right-0 top-6 flex min-h-11 min-w-11 items-center justify-center rounded-md text-mist hover:text-cyan active:text-ink disabled:opacity-50"
      >
        <Icon size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
