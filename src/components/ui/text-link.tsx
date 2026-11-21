import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ComponentProps } from "react";

type TextLinkProps = {
  href: ComponentProps<typeof Link>["href"];
  children: string;
  tone?: "night" | "paper";
  className?: string;
};

export function TextLink({ href, children, tone = "night", className = "" }: TextLinkProps) {
  return <Link href={href} data-tone={tone} className={`text-link inline-flex min-h-11 items-center gap-2 px-2 font-semibold ${className}`}>
    {children}<ArrowRight size={18} className="shrink-0" aria-hidden="true" />
  </Link>;
}
