import { CircleAlert, Info } from "lucide-react";

export function Banner({ variant = "info", children }: { variant?: "info" | "error"; children: string }) {
  const Icon = variant === "error" ? CircleAlert : Info;
  return <div role={variant === "error" ? "alert" : "status"}
    className={`flex min-w-0 items-start gap-2 rounded-xl border bg-card p-3 ${variant === "error" ? "border-alert text-alert" : "border-cyan text-ink"}`}>
    <Icon size={20} aria-hidden="true" className={`shrink-0 ${variant === "info" ? "text-cyan" : ""}`} />
    <p className="min-w-0 break-words">{children}</p>
  </div>;
}
