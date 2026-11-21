"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { Messages } from "@/i18n/messages";

export function ConfirmDialogSample({ m }: { m: Messages["devUi"] }) {
  const [open, setOpen] = useState(false);
  return <>
    <Button onClick={() => setOpen(true)}>{m.openDialog}</Button>
    <ConfirmDialog open={open} onCancel={() => setOpen(false)} onConfirm={() => setOpen(false)}
      title={m.dialogTitle} description={m.dialogDescription} confirmLabel={m.dialogConfirm} cancelLabel={m.dialogCancel} />
  </>;
}
