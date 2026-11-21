"use client";

import { TriangleAlert } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { Button } from "./button";
import { Panel } from "./panel";

type ConfirmDialogProps = {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  onClose?: () => void;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  confirmDisabled?: boolean;
};

export function ConfirmDialog({ open, onCancel, onConfirm, onClose, title, description, confirmLabel, cancelLabel, confirmDisabled }: ConfirmDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    const element = dialog.current;
    if (open && !element?.open) {
      element?.showModal();
      cancel.current?.focus();
    }
    else if (!open && element?.open) element.close();
  }, [open]);

  useEffect(() => {
    const element = dialog.current;
    return () => { element?.close(); };
  }, []);

  return <dialog ref={dialog} aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}
    className="confirm-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto border-0 bg-transparent p-0 text-ink"
    onCancel={(event) => { event.preventDefault(); onCancel(); }} onClose={() => { if (open) onCancel(); onClose?.(); }}
    onClick={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
    <Panel className="border-t-4 border-t-alert">
      <h2 id={`${id}-title`} className="flex items-start gap-3 font-display text-2xl font-semibold break-words">
        <TriangleAlert className="mt-1 shrink-0 text-alert" size={24} aria-hidden="true" />
        <span className="min-w-0">{title}</span>
      </h2>
      <p id={`${id}-description`} className="mt-3 break-words">{description}</p>
      <div className="mt-6 flex flex-col justify-end gap-3 sm:flex-row">
        <Button ref={cancel} onClick={onCancel}>{cancelLabel}</Button>
        <Button variant="dangerSolid" disabled={confirmDisabled} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Panel>
  </dialog>;
}
