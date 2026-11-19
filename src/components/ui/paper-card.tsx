import type { HTMLAttributes } from "react";

type PaperCardProps = HTMLAttributes<HTMLDivElement> & { tilt?: -1 | 0 | 1 };

export function PaperCard({ tilt = -1, className = "", ...props }: PaperCardProps) {
  return <div className={`paper-card min-w-0 p-4 ${className}`} data-tilt={tilt} {...props} />;
}
