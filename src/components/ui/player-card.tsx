import Image from "next/image";
import type { ReactNode } from "react";

type PlayerCardProps = {
  camp: "agence" | "cercle";
  campLabel: string;
  name: string;
  icon: string;
  children?: ReactNode;
};

export function PlayerCard({ camp, campLabel, name, icon, children }: PlayerCardProps) {
  return <div data-camp={camp} className="player-card flex min-w-0 items-center gap-3 rounded-xl bg-card p-3">
    <Image src={icon} width={64} height={64} alt="" className="player-icon shrink-0 rounded-full" />
    <div className="min-w-0 break-words">
      <p className="font-display text-xl font-semibold">{name}</p>
      <p className="player-camp text-sm">{campLabel}</p>
      {children}
    </div>
  </div>;
}
