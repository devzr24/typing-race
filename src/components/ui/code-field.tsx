import type { ComponentProps } from "react";
import { Field } from "./field";

export function CodeField({ className = "", ...props }: ComponentProps<typeof Field>) {
  return <Field autoCapitalize="characters" autoComplete="off" spellCheck={false}
    {...props} className={`min-w-0 font-mono uppercase tracking-widest ${className}`} />;
}
