import type { HTMLAttributes } from "react";

export function Stamp({ className = "", ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={`inline-block -rotate-6 border-2 border-stamp bg-paper px-2 font-display text-xl font-extrabold uppercase text-stamp ${className}`} {...props} />;
}
