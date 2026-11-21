import { ArrowDown } from "lucide-react";
import Link from "next/link";
import { HomeJoinForm } from "@/app/home-actions";
import { buttonClass } from "@/components/form-field";
import { TextLink } from "@/components/ui/text-link";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import type { HomeCounters } from "@/lib/home/counters";
import { registerPath, roomsPath } from "@/lib/routes";
import { HomeCta, type HomeViewer } from "./cta";
import { HeroStage } from "./hero-stage";

function LiveCounters({ counters, m }: { counters: HomeCounters; m: Messages }) {
  const items = [
    counters.agents ? format(counters.agents === 1 ? m.home.agentsOnlineOne : m.home.agentsOnlineMany, { count: counters.agents }) : null,
    counters.rooms ? format(counters.rooms === 1 ? m.home.roomsOpenOne : m.home.roomsOpenMany, { count: counters.rooms }) : null,
  ].filter((text) => text !== null);
  if (!items.length) return null;
  return <ul aria-label={m.home.live} className="home-live">
    {items.map((text) => <li key={text}><i className="race-live-dot" aria-hidden="true" />{text}</li>)}
  </ul>;
}

export function HomeHero({ m, viewer, welcome, caseNumber, counters }: {
  m: Messages; viewer: HomeViewer; welcome: string | null; caseNumber: string | null; counters: HomeCounters;
}) {
  return <HeroStage name={m.app.name} keiAlt={m.home.keiAlt}>
    <div className="home-hero-body">
      {welcome ? <p className="font-mono text-sm uppercase tracking-widest text-mist">{welcome}</p> : null}
      {caseNumber ? <p className="home-case-line font-mono text-sm text-mist">
        <span aria-hidden="true">{format(m.home.heroCase, { number: caseNumber })}<span className="home-blink">_</span></span>
        <span className="sr-only">{format(m.home.heroCaseLabel, { number: caseNumber })}</span>
      </p> : null}
      <h1 id="home-title" className="home-title">{m.home.titleLead} <em>{m.home.titleAccent}</em></h1>
      <p className="home-lead">{m.home.lead}</p>
      <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
        <HomeCta viewer={viewer} m={m} />
        {viewer === "guest" ? <Link href={registerPath(roomsPath())} className={buttonClass}>{m.home.createAccount}</Link> : null}
      </div>
      {viewer === "guest" ? <p className="max-w-prose text-sm text-mist">{m.home.guestHint}</p> : null}
      <div className="home-join-row">
        <HomeJoinForm />
        <TextLink href={roomsPath()}>{m.home.allRooms}</TextLink>
      </div>
      <LiveCounters counters={counters} m={m} />
    </div>
    <span className="home-scroll-cue" aria-hidden="true">
      {m.home.scrollCue}<ArrowDown size={16} />
    </span>
  </HeroStage>;
}
