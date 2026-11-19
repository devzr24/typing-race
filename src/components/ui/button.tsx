import { CircleAlert } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";
import { buttonClass, heroButtonClass, primaryButtonClass } from "@/components/form-field";

const variants = {
  primary: primaryButtonClass,
  hero: heroButtonClass,
  secondary: buttonClass,
  discreet: "inline-flex min-h-11 items-center justify-center gap-2 px-3 py-2 text-ink underline-offset-4 hover:underline disabled:opacity-50",
  danger: "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-alert px-4 py-2 font-display text-xl font-semibold text-alert disabled:opacity-50",
};

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  variant?: keyof typeof variants;
  children: string;
};

export function Button({ variant = "secondary", children, className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={`${variants[variant]} ${className}`} {...props}>
    {variant === "danger" ? <CircleAlert size={20} className="shrink-0" aria-hidden="true" /> : null}
    {children}
  </button>;
}
