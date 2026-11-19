import type { HTMLAttributes } from "react";

/** Panneau d'action : néon pour agir (ADR 0021), un seul niveau, sans papier. */
export function Panel({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`min-w-0 rounded-xl border border-line bg-card p-4 text-ink sm:p-6 ${className}`} {...props} />;
}
