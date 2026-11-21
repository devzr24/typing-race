"use client";

import { Paperclip } from "lucide-react";
import { motion, useMotionValue } from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import type { GradeId } from "@/lib/profile/grade";
import { PaperCard } from "./ui/paper-card";
import { Stamp } from "./ui/stamp";

export type DetectiveCardData = {
  name: string;
  image: string | null;
  agentNumber: string;
  joined: string;
  grade: GradeId;
  bestWpm: number;
  accuracy: number;
  wins: number;
};

type DetectiveCardProps =
  | { variant?: "profile"; data: DetectiveCardData; editing?: boolean; action?: ReactNode }
  | { variant: "example"; data?: never; editing?: never; action?: never };

export function DetectivePhoto({ name, image }: Pick<DetectiveCardData, "name" | "image">) {
  return <span className="detective-photo relative block w-fit border-2 border-current p-1.5">
    <Paperclip aria-hidden="true" size={24} className="absolute -top-3 left-2 -rotate-12" />
    {image
      ? <Image src={image} alt="" width={112} height={136}
        unoptimized={image.startsWith("/api/avatars/") || image.startsWith("blob:")} />
      : <span aria-hidden="true" className="grid place-items-center font-display text-5xl font-semibold uppercase">
        {name.charAt(0)}
      </span>}
  </span>;
}

export function DetectiveCard(props: DetectiveCardProps) {
  const { locale, m } = useI18n();
  const example = props.variant === "example";
  const data: DetectiveCardData = example ? {
    name: m.dossier.exampleAgent,
    image: "/characters/recrue-neutre.webp",
    agentNumber: "AG-0427",
    joined: "",
    grade: "inspecteur",
    bestWpm: 58,
    accuracy: 96,
    wins: 23,
  } : props.data;
  const heading = useId();
  const stage = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(false);
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const resetTilt = useCallback(() => {
    rotateX.set(0);
    rotateY.set(0);
    stage.current?.style.removeProperty("--detective-reflection-x");
  }, [rotateX, rotateY]);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const stats = [
    [m.dossier.record, format(m.dossier.threshold, { mpm: number.format(data.bestWpm) })],
    [m.dossier.precision, percent.format(data.accuracy / 100)],
    [m.dossier.solved, number.format(data.wins)],
  ];

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setEntered(true);
      observer.disconnect();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (props.editing) resetTilt();
  }, [props.editing, resetTilt]);

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (props.editing || event.pointerType !== "mouse" ||
      document.documentElement.classList.contains("fx-off") ||
      !window.matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
      resetTilt();
      return;
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
    const y = Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height));
    rotateX.set((0.5 - y) * 14);
    rotateY.set((x - 0.5) * 18);
    event.currentTarget.style.setProperty("--detective-reflection-x", `${(x - 0.5) * 60}%`);
  }

  return <div ref={stage} className="detective-stage mx-auto w-full max-w-md"
    data-editing={props.editing || undefined} onPointerMove={tilt} onPointerLeave={resetTilt} onPointerCancel={resetTilt}>
    <motion.article aria-labelledby={heading} className="detective-tilt" style={{ rotateX, rotateY }}>
      <PaperCard tilt={0} className="detective-card space-y-4 p-4 break-words sm:p-6">
        <span aria-hidden="true" className="detective-reflection" />
        <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-paper-ink/30 pb-3">
          <span className="font-logo text-3xl">{m.app.name}</span>
          <h2 id={heading} className="font-display text-xl font-semibold uppercase">{m.dossier.card}</h2>
        </header>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 sm:gap-5">
          <DetectivePhoto name={data.name} image={data.image} />
          <div className="min-w-0 space-y-2">
            <p className="font-display text-3xl font-extrabold [overflow-wrap:anywhere]">{data.name}</p>
            <p className="font-mono text-sm tabular-nums">{format(m.dossier.agentNumber, { id: data.agentNumber })}</p>
            {data.joined && <p className="text-sm">{format(m.dossier.joined, { date: data.joined })}</p>}
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-2 border-y border-paper-ink/30 py-3">
          {stats.map(([label, value]) => <div key={label} className="min-w-0 [overflow-wrap:anywhere]">
            <dt className="text-sm">{label}</dt>
            <dd className="font-display text-2xl font-extrabold tabular-nums">{value}</dd>
          </div>)}
        </dl>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 overflow-clip px-1 py-2">
          <span className="text-sm">{m.dossier.grade}</span>
          <Stamp className="detective-grade max-w-full [overflow-wrap:anywhere]" data-entered={entered || undefined}>
            {m.dossier.grades[data.grade]}
          </Stamp>
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-paper-ink/30 pt-3">
          <span className="text-sm">{example ? m.dossier.example : m.dossier.signed}</span>
          {props.action}
        </footer>
      </PaperCard>
    </motion.article>
  </div>;
}
