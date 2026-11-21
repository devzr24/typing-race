"use client";

import { racePath } from "@/lib/routes";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Bot, Flag, X } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { PaperCard } from "@/components/ui/paper-card";
import { Stamp } from "@/components/ui/stamp";
import { buttonClass, selectClass } from "@/components/form-field";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { chartScales, keyboardMisses, keyboardRows, keyIntensity, type ResultRow } from "@/lib/race/results-visuals";

const strokes = ["", "8 4", "2 4", "12 4 2 4", "5 3 1 3", "14 5"];
// Les tirets distincts (courbes et légende) identifient aussi chaque participant sans couleur.
const colors = ["text-cyan", "text-cercle", "text-ink", "text-mist"];

type ResultsProps = {
  results: ResultRow[]; selfId?: string; selectable?: boolean; canOpen?: boolean; actions?: ReactNode;
  caseNumber?: string; botIcons?: Record<string, string>; idPrefix?: string; headingLevel?: 2 | 3;
  botCamps?: Record<string, "agence" | "cercle">;
};

export function ordinal(rank: number, locale: Locale, ordinals: Messages["race"]["ordinals"]) {
  return format(ordinals[new Intl.PluralRules(locale, { type: "ordinal" }).select(rank)], { rank: new Intl.NumberFormat(locale).format(rank) });
}

export function groupBonuses(bonuses: readonly Pick<ResultRow["bonuses"][number], "type">[]) {
  const counts = new Map<ResultRow["bonuses"][number]["type"], number>();
  for (const { type } of bonuses) counts.set(type, (counts.get(type) ?? 0) + 1);
  return [...counts].map(([type, count]) => ({ type, count }));
}

function useResultsData({ results, selfId, idPrefix }: ResultsProps) {
  const { locale, m } = useI18n();
  const generatedId = useId();
  const uid = idPrefix ?? generatedId;
  const local = results.find((r) => r.id === selfId);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const integer = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const seconds = new Intl.NumberFormat(locale, { style: "unit", unit: "second", maximumFractionDigits: 1 });
  const duration = (ms: number | undefined) => ms === undefined ? m.results.unavailable : seconds.format(ms / 1000);
  return { locale, m, uid, local, number, integer, percent, duration };
}

export function RaceReport({ results, selfId, selectable = false, caseNumber, botIcons, botCamps, idPrefix }: Omit<ResultsProps, "canOpen">) {
  const { locale, m, uid, local, number, integer, percent, duration } = useResultsData({ results, selfId, idPrefix });
  const caseId = caseNumber ?? local?.raceId ?? results[0]?.raceId;

  function portrait(racer: ResultRow) {
    if (!racer.isBot) return <span className="text-ink"><Avatar name={racer.name} image={racer.image} /></span>;
    const icon = botIcons?.[racer.id];
    return icon ? <Image src={icon} alt="" width={32} height={32} className="size-8 shrink-0 rounded-full" /> : <Bot size={32} aria-hidden="true" className="shrink-0" />;
  }

  function status(racer: ResultRow) {
    const Icon = racer.status === "finished" ? Flag : X;
    return <Stamp className={`inline-flex max-w-full rotate-0! items-center gap-1 font-sans! text-sm! ${racer.status === "finished" ? "border-paper-ink! text-paper-ink!" : ""}`}>
      <Icon size={16} className="shrink-0" aria-hidden="true" />{m.results.outcomes[racer.status]}
    </Stamp>;
  }

  function bonuses(racer: ResultRow) {
    const counts = groupBonuses(racer.bonuses);
    return counts.length ? <ul className="flex flex-wrap gap-1">{counts.map(({ type, count }) => <li key={type} className="border border-paper-ink/30 px-2 py-1 text-sm">
      {format(m.results.bonusCount, { bonus: m.race.bonuses[type], count: integer.format(count) })}
    </li>)}</ul> : m.results.none;
  }

  function participant(racer: ResultRow) {
    return <span className="flex min-w-0 items-center gap-2">{portrait(racer)}<span className="min-w-0 break-words"><span>{racer.name}{racer.isBot ? ` (${m.room.bot})` : ""}</span>{racer.id === selfId ? <span className="ml-1 font-semibold">{m.room.you}</span> : null}</span></span>;
  }

  const Heading = selectable ? "h1" : "h2";
  const Subheading = selectable ? "h2" : "h3";
  return <>
    <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-paper-ink pb-5">
      <div className="min-w-0">
        <Heading id={`${uid}-title`} className="text-3xl font-semibold">{m.results.report}</Heading>
        {caseId ? <p className="mt-2 break-words font-mono text-sm">{format(m.results.caseNumber, { number: caseId })}</p> : null}
        <p className="mt-2 text-sm">{m.room.results}</p>
      </div>
      <Stamp>{m.results.filed}</Stamp>
    </header>
    {local ? <dl className="grid grid-cols-2 items-center gap-4 sm:grid-cols-4">
      <div className="min-w-0"><dt className="text-sm uppercase">{m.results.rank}</dt><dd className="mt-2"><Stamp className={`inline-flex size-20 items-center justify-center rounded-full ${local.rank >= 100 ? "text-xl" : local.rank >= 10 ? "text-2xl" : "text-4xl"}`}>{ordinal(local.rank, locale, m.race.ordinals)}</Stamp></dd></div>
      {[
        [m.race.netMpm, number.format(local.netMpm)],
        [m.race.accuracy, percent.format(local.accuracy / 100)],
        [m.results.time, duration(local.elapsedMs)],
      ].map(([label, value]) => <div key={label} className="min-w-0">
        <dt className="text-sm uppercase">{label}</dt>
        <dd className="break-words font-display text-4xl font-semibold">{value}</dd>
      </div>)}
    </dl> : null}
    {local?.isPersonalBest ? <p role="status" className="font-semibold text-stamp">{m.results.personalBest}</p> : null}

    <section aria-labelledby={`${uid}-podium`}>
      <Subheading id={`${uid}-podium`} className="mb-3 text-lg font-medium">{m.results.podium}</Subheading>
      <ol className="report-podium">
        {[...results].sort((a, b) => a.rank - b.rank).slice(0, 3).map((r, index) => <li key={r.id} data-place={index + 1} className="flex min-w-0 flex-col items-center justify-end gap-2 p-2 text-center sm:p-3">
          {index === 0 ? <Stamp>{ordinal(r.rank, locale, m.race.ordinals)}</Stamp> : <span className="font-display text-2xl font-semibold">{ordinal(r.rank, locale, m.race.ordinals)}</span>}
          {portrait(r)}
          <span className="line-clamp-2 w-full break-words text-sm font-semibold" title={r.name}>{r.name}</span>
          {(!r.isBot || botCamps?.[r.id]) ? <span className="report-camp inline-flex items-center gap-1 text-sm" data-camp={r.isBot ? botCamps?.[r.id] : "agence"}>
            <span aria-hidden="true" />{m.characters.camps[r.isBot ? botCamps![r.id] : "agence"]}
          </span> : <span className="inline-flex items-center gap-1 text-sm"><Bot size={14} aria-hidden="true" />{m.room.bot}</span>}
          <span className="w-full break-words font-display text-xl font-semibold">{number.format(r.netMpm)} {m.race.mpm}</span>
        </li>)}
      </ol>
    </section>

    {/* Zone défilante atteignable au clavier (WCAG : scrollable-region-focusable). */}
    <div className="report-register overflow-x-auto" tabIndex={0} role="region" aria-label={m.results.table}>
      <table className="w-full text-left text-sm">
        <caption className="mb-3 text-left text-lg font-medium">{m.results.table}</caption>
        <thead><tr>{[m.results.rank, m.results.participant, m.race.netMpm, m.results.rawMpm, m.race.accuracy, m.results.errors, m.results.time, m.results.status, m.results.bonuses].map((label, index) => <th key={label} scope="col" className={`border-b-2 border-paper-ink px-2 py-3 whitespace-nowrap ${index >= 2 && index <= 6 ? "text-right" : ""}`}>{label}</th>)}</tr></thead>
        <tbody>{results.map((r) => <tr key={r.id} data-self={r.id === selfId}>
          <td className="border-b border-paper-ink/30 p-2">{integer.format(r.rank)}</td>
          <th scope="row" className="border-b border-paper-ink/30 p-2 font-medium">{participant(r)}</th>
          <td className="border-b border-paper-ink/30 p-2 text-right font-mono font-bold tabular-nums">{number.format(r.netMpm)}</td>
          <td className="border-b border-paper-ink/30 p-2 text-right font-mono tabular-nums">{number.format(r.grossMpm)}</td>
          <td className="border-b border-paper-ink/30 p-2 text-right font-mono tabular-nums">{percent.format(r.accuracy / 100)}</td>
          <td className="border-b border-paper-ink/30 p-2 text-right font-mono tabular-nums">{integer.format(r.errors)}</td>
          <td className="border-b border-paper-ink/30 p-2 text-right font-mono whitespace-nowrap tabular-nums">{duration(r.elapsedMs)}</td>
          <td className="border-b border-paper-ink/30 p-2">{status(r)}</td>
          <td className="border-b border-paper-ink/30 p-2">{bonuses(r)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <section className="report-register-mobile" aria-labelledby={`${uid}-mobile-register`}>
      <Subheading id={`${uid}-mobile-register`} className="mb-3 text-xl font-semibold">{m.results.table}</Subheading>
      <ol className="flex flex-col gap-3">{results.map((r) => <li key={r.id} className="report-runner border border-paper-ink/30 p-3" data-self={r.id === selfId}>
        <div className="flex items-start gap-2">
          <span className="font-mono tabular-nums">{ordinal(r.rank, locale, m.race.ordinals)}</span>
          <div className="min-w-0 flex-1">{participant(r)}</div>
        </div>
        <p className="mt-3 font-mono text-right tabular-nums"><strong className="text-3xl">{number.format(r.netMpm)}</strong> {m.race.netMpm}</p>
        <details className="mt-2">
          <summary className="min-h-11 cursor-pointer py-3 font-semibold">{m.results.details}</summary>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            {[[m.results.rawMpm, number.format(r.grossMpm)], [m.race.accuracy, percent.format(r.accuracy / 100)], [m.results.errors, integer.format(r.errors)], [m.results.time, duration(r.elapsedMs)]].map(([label, value]) => <div key={label} className="contents"><dt>{label}</dt><dd className="text-right font-mono tabular-nums">{value}</dd></div>)}
            <dt>{m.results.status}</dt><dd className="text-right">{status(r)}</dd>
            <dt className="col-span-2">{m.results.bonuses}</dt><dd className="col-span-2">{bonuses(r)}</dd>
          </dl>
        </details>
      </li>)}</ol>
    </section>
  </>;
}

export function RacePermalink({ results, selfId, canOpen }: ResultsProps) {
  const { m } = useI18n();
  const local = results.find((racer) => racer.id === selfId);
  return canOpen && local?.raceId ? <div className="flex flex-wrap gap-3"><Link href={racePath(local.raceId)} className={buttonClass}>{m.results.permalink}<ArrowUpRight size={20} aria-hidden="true" className="shrink-0" /></Link></div> : null;
}

export function RaceAnalysis({ results, selfId, selectable = false, idPrefix, headingLevel = 2 }: ResultsProps) {
  const { locale, m, uid, number, integer, duration } = useResultsData({ results, selfId, idPrefix });
  const [selectedId, setSelectedId] = useState(selfId ?? results[0]?.id);
  const selected = results.find((r) => r.id === (selectable ? selectedId : selfId));
  const scales = chartScales(results);
  const misses = keyboardMisses(selected?.missedKeys ?? {}, locale);
  const maxMisses = Math.max(0, ...Object.values(misses));
  const rows = keyboardRows(locale);
  const knownKeys = new Set([...rows.flat(), " "]);
  const extras = Object.keys(misses).filter((key) => !knownKeys.has(key));

  function keycap(key: string) {
    const label = key === " " ? m.results.space : key;
    const count = misses[key] ?? 0;
    const errors = format(m.results.keyErrors[count === 1 ? "one" : "other"], { count: integer.format(count) });
    return <li key={key} title={`${label}${errors}`} className="relative min-w-7 overflow-hidden rounded border border-line px-1 py-2 text-center font-mono text-sm">
      <span aria-hidden className="absolute inset-0 bg-alert" style={{ opacity: keyIntensity(count, maxMisses) * 0.65 }} />
      <span className="relative">{label}<span className="sr-only">{errors}</span></span>
    </li>;
  }

  const Subheading = headingLevel === 2 ? "h2" : "h3";
  return <>
    <figure className="report-panel min-w-0 rounded-xl border border-line bg-card p-3 text-ink sm:p-5" aria-labelledby={`${uid}-chart`}>
      <figcaption id={`${uid}-chart`} className="text-lg font-medium">{m.results.chart}</figcaption>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={m.results.chart}>
      <svg viewBox="0 0 720 290" role="img" aria-labelledby={`${uid}-chart-title ${uid}-chart-desc`} className="min-w-[720px] w-full text-mist">
        <title id={`${uid}-chart-title`}>{m.results.chart}</title>
        <desc id={`${uid}-chart-desc`}>{m.results.chartSummary} {results.map((r) => format(m.results.seriesSummary, { name: r.name, mpm: number.format(r.netMpm), time: duration(r.elapsedMs) })).join(" ")}</desc>
        {[0, 1, 2, 3, 4].map((tick) => {
          const x = 60 + tick * 150;
          const y = 240 - tick * 50;
          return <g key={tick} className="font-mono text-xs">
            <path d={`M60 ${y}H660`} className="stroke-line" fill="none" />
            <text x="52" y={y + 4} textAnchor="end" fill="currentColor">{number.format(scales.maxMpm * tick / 4)}</text>
            <text x={x} y="260" textAnchor="middle" fill="currentColor">{number.format(scales.maxTime * tick / 4)}</text>
          </g>;
        })}
        <path d="M60 40V240H660" stroke="currentColor" fill="none" />
        <text x="60" y="22" fill="currentColor" className="text-xs">{m.race.mpm}</text>
        <text x="360" y="282" textAnchor="middle" fill="currentColor" className="text-xs">{m.results.seconds}</text>
        {results.map((r, index) => {
          const points = [{ t: 0, mpm: 0 }, ...r.series, { t: r.elapsedMs ?? r.series.at(-1)?.t ?? 0, mpm: r.netMpm }];
          // Longueur et espacement des tirets restent uniques même avec 30 coureurs.
          const dash = index < strokes.length ? strokes[index] : `${index + 2} 3 2 ${index + 3}`;
          return <polyline key={r.id} points={points.map((p) => `${scales.x(p.t)},${scales.y(p.mpm)}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray={dash} className={colors[index % colors.length]} />;
        })}
      </svg>
      </div>
      <ul aria-label={m.results.legend} className="flex flex-wrap gap-3 text-sm">{results.map((r, index) => <li key={r.id} className="flex min-w-0 items-center gap-2">
        <svg width="40" height="12" aria-hidden className={`shrink-0 ${colors[index % colors.length]}`}><path d="M0 6H40" stroke="currentColor" strokeWidth="2" strokeDasharray={index < strokes.length ? strokes[index] : `${index + 2} 3 2 ${index + 3}`} /></svg><span className="min-w-0 break-words">{r.name}</span>
      </li>)}</ul>
    </figure>

    {selectable ? <label className="flex min-w-0 flex-col gap-2">{m.results.chooseParticipant}<select className={`${selectClass} min-h-11 w-full text-ink`} value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>{results.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label> : null}
    {selected ? <section aria-labelledby={`${uid}-keyboard`} className="report-panel flex min-w-0 flex-col gap-3 rounded-xl border border-line bg-card p-3 text-ink sm:p-5">
      <Subheading id={`${uid}-keyboard`} className="text-lg font-medium">{format(m.results.keyboard, { name: selected.name })}</Subheading>
      <p className="text-sm text-mist">{m.results.keyboardSummary}</p>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={format(m.results.keyboard, { name: selected.name })}><div className="flex min-w-max flex-col items-center gap-1">
        {rows.map((row, index) => <ul key={index} className="flex gap-1">{row.map(keycap)}</ul>)}
        <ul className="flex gap-1">{[" ", ...extras].map(keycap)}</ul>
      </div></div>
    </section> : null}
  </>;
}

export function RaceResults({ actions, ...props }: ResultsProps) {
  const uid = useId();
  return <section className="flex min-w-0 flex-col gap-4" aria-labelledby={`${uid}-title`}>
    <PaperCard tilt={0} className="investigation-report flex flex-col gap-6 sm:p-6">
      <RaceReport {...props} idPrefix={uid} />
      <RaceAnalysis {...props} idPrefix={uid} headingLevel={props.selectable ? 2 : 3} />
    </PaperCard>
    <RacePermalink {...props} />
    {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
  </section>;
}
