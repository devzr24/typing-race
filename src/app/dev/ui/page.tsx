import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { CodeField } from "@/components/ui/code-field";
import { Field } from "@/components/ui/field";
import { KeiBubble } from "@/components/ui/kei-bubble";
import { Panel } from "@/components/ui/panel";
import { PaperCard } from "@/components/ui/paper-card";
import { PlayerCard } from "@/components/ui/player-card";
import { Stamp } from "@/components/ui/stamp";
import { TextLink } from "@/components/ui/text-link";
import { Tabs } from "@/components/ui/tabs";
import type { Messages } from "@/i18n/messages/fr";
import { getMessages } from "@/i18n/server";
import { ConfirmDialogSample } from "./confirm-dialog-sample";
import { StepNavSample } from "./step-nav-sample";

// Aperçu de :focus-visible, sans déplacer le focus clavier entre les exemples.
const focusClass = "outline-2 outline-offset-2 outline-cyan";

function Sample({ label, children }: { label: string; children: ReactNode }) {
  return <div className="min-w-0 space-y-3">
    <p className="text-sm">{label}</p>
    {children}
  </div>;
}

function Specimens({ m, prefix }: { m: Messages["devUi"]; prefix: string }) {
  const tabs = [
    { value: "brief", label: m.tabBrief, content: m.paperText },
    { value: "report", label: m.tabReport, content: m.reportText },
  ];
  const sections: { title: string; content: ReactNode }[] = [
    ...(["primary", "hero", "secondary", "discreet", "danger", "dangerSolid"] as const).map((variant) => ({
      title: m.buttons[variant],
      content: <div className="grid gap-4">
        <Sample label={m.rest}><Button variant={variant}>{m.action}</Button></Sample>
        <Sample label={m.focus}><Button variant={variant} className={focusClass}>{m.action}</Button></Sample>
        <Sample label={m.disabled}><Button variant={variant} disabled>{m.action}</Button></Sample>
      </div>,
    })),
    { title: m.paperCard, content: <div className="grid gap-4">
      {([-1, 0, 1] as const).map((tilt) => <PaperCard key={tilt} tilt={tilt}>{m.paperText}</PaperCard>)}
      <Sample label={m.focus}>
        <PaperCard tabIndex={0} className="outline-2 outline-offset-2 outline-paper-ink">{m.paperText}</PaperCard>
      </Sample>
    </div> },
    { title: m.textLink, content: <div className="grid gap-4">
      <div className="bg-night p-2 text-ink"><TextLink href="/dev/ui">{m.linkNight}</TextLink></div>
      <div className="bg-paper p-2 text-paper-ink"><TextLink href="/dev/ui" tone="paper">{m.linkPaper}</TextLink></div>
    </div> },
    { title: m.confirmDialog, content: <ConfirmDialogSample m={m} /> },
    { title: m.panel, content: <Panel>{m.panelText}</Panel> },
    { title: m.stamp, content: <Stamp>{m.stampText}</Stamp> },
    { title: m.tabs, content: <div className="grid gap-4">
      <Sample label={m.rest}><Tabs label={m.tabs} items={tabs} /></Sample>
      <Sample label={m.focus}>
        <div className="[&_[role=tab][aria-selected=true]]:outline-2 [&_[role=tab][aria-selected=true]]:outline-offset-2 [&_[role=tab][aria-selected=true]]:outline-paper-ink">
          <Tabs label={m.tabs} items={tabs} />
        </div>
      </Sample>
    </div> },
    { title: m.stepNav, content: <StepNavSample label={m.stepNav} steps={m.steps} /> },
    { title: m.playerCard, content: <div className="grid gap-4">
      <PlayerCard camp="agence" campLabel={m.agency} name={m.playerName} icon="/characters/kei-icone.webp" />
      <PlayerCard camp="cercle" campLabel={m.circle} name={m.opponentName} icon="/characters/corbeau-icone.webp" />
    </div> },
    ...([Field, CodeField] as const).map((Component, index) => ({
      title: index === 0 ? m.field : m.codeField,
      content: <Panel className="grid gap-4">
        {(["rest", "focus", "disabled", "error"] as const).map((state) => <Sample key={state} label={m[state]}>
          <Component id={`${prefix}-field-${index}-${state}`} label={index === 0 ? m.fieldLabel : m.codeLabel}
            defaultValue={index === 0 ? m.playerName : m.codeExample}
            hint={m.hint} error={state === "error" ? m.errorText : undefined}
            disabled={state === "disabled"} className={`min-h-11 min-w-0 ${state === "focus" ? `${focusClass} outline-offset-0 border-cyan` : ""}`} />
        </Sample>)}
      </Panel>,
    })),
    { title: m.keiBubble, content: <KeiBubble label={m.keiLabel}>{m.keiText}</KeiBubble> },
    { title: m.banner, content: <div className="grid gap-4">
      <Sample label={m.rest}><Banner>{m.infoText}</Banner></Sample>
      <Sample label={m.error}><Banner variant="error">{m.errorText}</Banner></Sample>
    </div> },
  ];

  return sections.map(({ title, content }) => <section key={title} className="min-w-0 space-y-4">
    <h4 className="font-display text-xl font-semibold">{title}</h4>
    {content}
  </section>);
}

export default async function DevUiPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const { devUi: m } = await getMessages();

  return <main id="contenu" tabIndex={-1} className="space-y-6 p-4">
    <h1 className="font-display text-3xl font-semibold">{m.title}</h1>
    <p>{m.description}</p>
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      {(["light", "dark"] as const).map((theme) => <section key={theme}
        className={`${theme === "light" ? "scheme-light" : "scheme-dark"} min-w-0 space-y-4 bg-night p-4 text-ink`}>
        <h2 className="font-display text-2xl font-semibold">{m.themes[theme]}</h2>
        {([
          ["night", "bg-night text-ink"],
          ["card", "bg-card text-ink"],
          ["paper", "bg-paper text-paper-ink"],
        ] as const).map(([surface, className]) => <section key={surface} className={`min-w-0 space-y-8 p-4 ${className}`}>
          <h3 className="font-display text-xl font-semibold">{m.surfaces[surface]}</h3>
          <Specimens m={m} prefix={`${theme}-${surface}`} />
        </section>)}
      </section>)}
    </div>
  </main>;
}
