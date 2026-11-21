import type { ButtonHTMLAttributes, Ref } from "react";
import { buttonClass, heroButtonClass, primaryButtonClass } from "@/components/form-field";

const variants = {
  primary: primaryButtonClass,
  hero: heroButtonClass,
  secondary: buttonClass,
  discreet: "inline-flex min-h-11 items-center justify-center gap-2 px-3 py-2 text-ink hover:not-disabled:bg-ink/10 disabled:opacity-50",
  danger: "button-danger inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2 font-display text-xl font-semibold uppercase text-alert disabled:opacity-50",
  dangerSolid: "button-danger-solid inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2 font-display text-xl font-semibold uppercase text-night disabled:opacity-50",
};

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  variant?: keyof typeof variants;
  children: string;
  ref?: Ref<HTMLButtonElement>;
};

export function Button({ variant = "secondary", children, className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={`${variants[variant]} ${className}`} {...props}>
    {children}
  </button>;
}
