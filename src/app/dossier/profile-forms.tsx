"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { FormError, FormField, inputClass } from "@/components/form-field";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { PaperCard } from "@/components/ui/paper-card";
import { useI18n } from "@/i18n/client";
import { errorText } from "@/i18n/format";
import { GUEST_PSEUDO_MAX_LENGTH, GUEST_PSEUDO_MIN_LENGTH } from "@/lib/auth/limits";
import { updateDisplayName, uploadAvatar, type ProfileFormState } from "@/lib/profile/actions";

const initialState: ProfileFormState = {};

export function ProfileForms({ name }: { name: string }) {
  const { m } = useI18n();
  const [previewName, setPreviewName] = useState(name);
  const [nameState, nameAction, namePending] = useActionState(updateDisplayName, initialState);
  const [avatarState, avatarAction, avatarPending] = useActionState(async (prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> => {
    const file = formData.get("avatar");
    if (file instanceof File && file.size > 2 * 1024 * 1024) return { error: "avatarTooLarge" };
    return uploadAvatar(prev, formData);
  }, initialState);
  // Nouvelle requête après l'enregistrement : elle porte le JWT réécrit, l'en-tête l'affiche.
  const router = useRouter();
  useEffect(() => {
    if (nameState.saved || avatarState.saved) router.refresh();
  }, [nameState, avatarState, router]);
  return <div className="grid grid-cols-1 gap-6 break-words sm:grid-cols-2">
    <form action={nameAction} className="flex min-w-0 flex-col gap-3" noValidate>
      <FormError message={nameState.error && errorText(m, nameState.error)} />
      <FormField id="name" label={m.profile.name} hint={m.profile.nameHint} defaultValue={name}
        onChange={(event) => setPreviewName(event.target.value)}
        className="min-w-0 w-full"
        minLength={GUEST_PSEUDO_MIN_LENGTH} maxLength={GUEST_PSEUDO_MAX_LENGTH} required autoComplete="nickname" />
      <PaperCard tilt={0} className="border-l-4 border-paper-ink">
        <p className="font-mono text-sm">{m.dossier.preview}</p>
        <p className="mt-2 break-words font-display text-2xl font-semibold">{previewName || name}</p>
      </PaperCard>
      <Button type="submit" variant="secondary" disabled={namePending}>
        {namePending ? m.profile.saving : m.profile.saveName}
      </Button>
      {nameState.saved ? <Banner variant="info">{m.profile.saved}</Banner> : null}
    </form>
    <form action={avatarAction} className="flex min-w-0 flex-col gap-3" noValidate>
      <FormError message={avatarState.error && errorText(m, avatarState.error)} />
      <FormField id="avatar" type="file" label={m.profile.avatar} hint={m.profile.avatarHint}
        className={`${inputClass} min-w-0 w-full`}
        accept="image/jpeg,image/png,image/webp" required />
      <Button type="submit" variant="secondary" disabled={avatarPending}>
        {avatarPending ? m.profile.saving : m.profile.saveAvatar}
      </Button>
      {avatarState.saved ? <Banner variant="info">{m.profile.saved}</Banner> : null}
    </form>
  </div>;
}
