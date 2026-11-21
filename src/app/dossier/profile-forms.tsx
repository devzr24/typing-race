"use client";

import { CircleAlert, PenLine } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { DetectiveCard, DetectivePhoto, type DetectiveCardData } from "@/components/detective-card";
import { buttonClass, FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { useI18n } from "@/i18n/client";
import { errorText } from "@/i18n/format";
import type { ErrorCode } from "@/i18n/messages";
import { GUEST_PSEUDO_MAX_LENGTH, GUEST_PSEUDO_MIN_LENGTH } from "@/lib/auth/limits";
import { updateDisplayName, uploadAvatar } from "@/lib/profile/actions";

const avatarMaxBytes = 2 * 1024 * 1024;

export function EditableDetectiveCard({ data }: { data: DetectiveCardData }) {
  const { m } = useI18n();
  const [editing, setEditing] = useState(false);

  return <>
    <DetectiveCard data={data} editing={editing} action={
      <button type="button" className={`${buttonClass} detective-edit`} aria-haspopup="dialog"
        onClick={() => setEditing(true)}>
        <PenLine aria-hidden="true" size={20} className="shrink-0" />
        {m.dossier.edit}
      </button>
    } />
    {editing && <ProfileDialog name={data.name} image={data.image} onDismiss={() => setEditing(false)} />}
  </>;
}

function ProfileDialog({ name, image, onDismiss }: Pick<DetectiveCardData, "name" | "image"> & { onDismiss: () => void }) {
  const { m } = useI18n();
  const router = useRouter();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const photoButton = useRef<HTMLButtonElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [savedName, setSavedName] = useState(name);
  const [selection, setSelection] = useState<{ file: File; url?: string }>();
  const [dragging, setDragging] = useState(false);
  const [nameError, setNameError] = useState<string>();
  const [photoError, setPhotoError] = useState<string>();
  const [nameSaved, setNameSaved] = useState(false);
  const [pending, startSaving] = useTransition();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    element?.querySelector<HTMLInputElement>('input[name="name"]')?.focus();
    return () => element?.close();
  }, []);

  const preview = selection?.url;
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  useEffect(() => {
    if (pending) return;
    if (nameError) dialog.current?.querySelector<HTMLInputElement>('input[name="name"]')?.focus();
    else if (photoError) photoButton.current?.focus();
  }, [nameError, photoError, pending]);

  function dismiss() {
    dialog.current?.close();
    onDismiss();
  }

  function fileError(file: File): ErrorCode | undefined {
    if (file.size > avatarMaxBytes) return "avatarTooLarge";
    if (!file.size) return "avatarUnreadable";
  }

  function selectPhoto(file: File | undefined) {
    if (!file || pending) return;
    const error = fileError(file);
    setPhotoError(error && errorText(m, error));
    setSelection({ file, url: error ? undefined : URL.createObjectURL(file) });
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const nextName = String(form.get("name"));
    const file = selection?.file;
    const error = file && fileError(file);
    setNameError(undefined);
    setPhotoError(error && errorText(m, error));
    if (error) return;

    startSaving(async () => {
      if (nextName !== savedName) {
        try {
          const result = await updateDisplayName({}, form);
          if (!result.saved) {
            setNameError(result.error ? errorText(m, result.error) : m.dossier.saveFailed);
            return;
          }
          setSavedName(nextName);
          setNameSaved(true);
        } catch {
          setNameError(m.dossier.saveFailed);
          return;
        }
      }

      if (file) {
        const photo = new FormData();
        photo.set("avatar", file);
        try {
          const result = await uploadAvatar({}, photo);
          if (!result.saved) {
            setPhotoError(result.error ? errorText(m, result.error) : m.dossier.saveFailed);
            router.refresh();
            return;
          }
        } catch {
          setPhotoError(m.dossier.saveFailed);
          router.refresh();
          return;
        }
      }

      router.refresh();
      dismiss();
    });
  }

  return <dialog ref={dialog} aria-labelledby={`${id}-title`} className="confirm-dialog detective-dialog text-ink"
    onCancel={(event) => { event.preventDefault(); if (!pending) dismiss(); }}>
    <Panel>
      <h2 id={`${id}-title`} className="font-display text-2xl font-semibold">{m.dossier.editTitle}</h2>
      <form onSubmit={save} noValidate className="mt-4">
        <fieldset disabled={pending} className="min-w-0 space-y-5">
          <div className="grid min-w-0 gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="min-w-0 space-y-2">
              <p className="text-sm font-medium">{m.profile.avatar}</p>
              <input ref={fileInput} type="file" hidden aria-label={m.profile.avatar}
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  selectPhoto(event.target.files?.[0]);
                  event.target.value = "";
                }} />
              <button ref={photoButton} type="button"
                className="detective-photo-button grid min-h-11 justify-items-center gap-2 rounded-md border border-mist px-3 pt-5 pb-2 text-sm font-semibold"
                data-dragging={dragging || undefined} data-invalid={!!photoError || undefined}
                aria-describedby={`${id}-photo-hint${photoError ? ` ${id}-photo-error` : ""}`}
                onClick={() => fileInput.current?.click()}
                onDragOver={(event) => {
                  if (!event.dataTransfer.types.includes("Files")) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "copy";
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  selectPhoto(event.dataTransfer.files[0]);
                }}>
                <span aria-hidden="true" className="pointer-events-none">
                  <DetectivePhoto name={name} image={preview ?? image} />
                </span>
                <span className="pointer-events-none">{m.dossier.changePhoto}</span>
              </button>
              <p id={`${id}-photo-hint`} className="text-sm text-mist">{m.profile.avatarHint} {m.dossier.dropPhoto}</p>
              {photoError && <p id={`${id}-photo-error`} role="alert" className="flex items-start gap-2 text-sm text-alert">
                <CircleAlert size={18} className="shrink-0" aria-hidden="true" />{photoError}
              </p>}
            </div>
            <div className="min-w-0 space-y-2">
              <FormField id={`${id}-name`} name="name" label={m.profile.name} hint={m.profile.nameHint}
                error={nameError} defaultValue={name} onChange={() => setNameError(undefined)}
                className="min-h-11 w-full" minLength={GUEST_PSEUDO_MIN_LENGTH}
                maxLength={GUEST_PSEUDO_MAX_LENGTH} required autoComplete="nickname" />
              {nameSaved && photoError && <p role="status" className="text-sm text-mist">{m.dossier.nameSaved}</p>}
            </div>
          </div>
          <div className="flex flex-col justify-end gap-2 sm:flex-row">
            <Button variant="discreet" onClick={dismiss}>{m.dossier.cancel}</Button>
            <Button type="submit" variant="primary">{pending ? m.profile.saving : m.dossier.save}</Button>
          </div>
        </fieldset>
      </form>
    </Panel>
  </dialog>;
}
