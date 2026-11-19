"use client";

import { useState } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import { buttonClass, inputClass } from "@/components/form-field";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { invitePath } from "@/lib/routes";
import type { CreatedInvite, PublicInvite } from "@/lib/rooms/types";
import type { HostCommand } from "@/lib/rooms/schemas";

export function RoomInvitations({ invites, createdInvites, commandsDisabled, command }: {
  invites: PublicInvite[]; createdInvites: CreatedInvite[]; commandsDisabled: boolean; command: (command: HostCommand) => void;
}) {
  const { locale, m } = useI18n();
  const number = new Intl.NumberFormat(locale);
  return <>
        <details className="group border-t border-line">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 font-medium">
            {m.room.invitePlayers}<ChevronDown size={16} className="group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="flex flex-col gap-3 border-t border-line p-4">
            <p className="text-sm text-mist">{m.room.inviteOnce}</p>
            <form onSubmit={(event) => {
              event.preventDefault();
              command({ type: "createInvites", count: Number(new FormData(event.currentTarget).get("count")) });
            }} className="flex flex-col gap-2">
              <label className="flex flex-wrap items-center gap-2">{m.room.inviteCount}<input name="count" type="number" min={1} max={30} required defaultValue={1} className={inputClass} /></label>
              <button className={buttonClass} disabled={commandsDisabled}>{m.room.generateInvites}</button>
            </form>
            <ul className="flex flex-col gap-2">
              {invites.map((invite, index) => {
                const created = createdInvites.find((i) => i.id === invite.id);
                return <li key={invite.id} className="flex flex-wrap items-center gap-2 rounded border border-line p-2">
                  <span>{format(m.room.inviteNumber, { number: number.format(index + 1) })}</span>
                  <span>{invite.revoked ? m.room.inviteRevoked : invite.used ? format(m.room.inviteUsed, { name: invite.usedByName ?? "" }) : m.room.inviteUnused}</span>
                  {created && !invite.revoked ? <CopyButton text={`${window.location.origin}${invitePath(created.token)}`} /> : null}
                </li>;
              })}
            </ul>
          </div>
        </details>

  </>;
}

export function CopyButton({ text }: { text: string }) {
  const { m } = useI18n();
  const [copied, setCopied] = useState(false);
  const Icon = copied ? Check : Copy;
  return (
    <>
      <button
        type="button"
        className="icon-frame"
        aria-label={m.room.copy}
        title={m.room.copy}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            setCopied(false);
          }
        }}
      >
        <Icon size={18} aria-hidden="true" />
      </button>
      {/* Annonce « Copié ! » aux lecteurs d'écran, et affichée à côté de l'icône. */}
      <span className="text-sm" aria-live="polite">
        {copied ? m.room.copied : ""}
      </span>
    </>
  );
}
