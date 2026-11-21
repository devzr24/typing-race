"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PasswordField } from "@/components/ui/password-field";
import { useI18n } from "@/i18n/client";
import { errorText, format } from "@/i18n/format";
import type { ErrorCode } from "@/i18n/messages";
import { continueAsGuest, loginWithPassword, type FormState } from "@/lib/auth/actions";
import { GUEST_PSEUDO_MAX_LENGTH, GUEST_PSEUDO_MIN_LENGTH } from "@/lib/auth/limits";

const initialState: FormState = {};

export function PasswordLoginForm({ next }: { next: string }) {
  const { m } = useI18n();
  const [state, action, pending] = useActionState(loginWithPassword, initialState);
  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      <input type="hidden" name="next" value={next} />
      {state.error ? <Banner variant="error">{errorText(m, state.error)}</Banner> : null}
      <Field
        id="username"
        label={m.login.username}
        autoComplete="username"
        spellCheck={false}
        autoCapitalize="none"
        required
        defaultValue={state.values?.username}
        error={state.fieldErrors?.username && errorText(m, state.fieldErrors.username)}
      />
      <PasswordField
        id="password"
        label={m.login.password}
        autoComplete="current-password"
        required
        error={state.fieldErrors?.password && errorText(m, state.fieldErrors.password)}
      />
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? m.login.submitting : m.login.submit}
      </Button>
    </form>
  );
}

export function GuestForm({ next }: { next: string }) {
  const { m } = useI18n();
  const [state, action, pending] = useActionState(continueAsGuest, initialState);
  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      <input type="hidden" name="next" value={next} />
      {state.error ? <Banner variant="error">{errorText(m, state.error)}</Banner> : null}
      <Field
        id="pseudo"
        label={m.login.pseudo}
        autoComplete="off"
        spellCheck={false}
        autoCapitalize="none"
        required
        minLength={GUEST_PSEUDO_MIN_LENGTH}
        maxLength={GUEST_PSEUDO_MAX_LENGTH}
        hint={format(m.login.pseudoHint)}
        defaultValue={state.values?.pseudo}
        error={state.fieldErrors?.pseudo && errorText(m, state.fieldErrors.pseudo)}
      />
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? m.login.guestSubmitting : m.login.guestSubmit}
      </Button>
    </form>
  );
}

// Erreurs renvoyées par Auth.js dans l'URL après un échec GitHub/Discord.
const OAUTH_ERRORS: Record<string, ErrorCode> = {
  AccessDenied: "oauthAccessDenied",
  Configuration: "oauthConfiguration",
  OAuthAccountNotLinked: "oauthAlreadySignedIn",
};

export function OAuthErrorMessage() {
  const { m } = useI18n();
  const code = useSearchParams().get("error");
  if (!code || code === "CredentialsSignin") return null;
  // Object.hasOwn : « ?error=constructor » ne doit pas lire une propriété héritée d'Object.
  const errorCode = Object.hasOwn(OAUTH_ERRORS, code) ? OAUTH_ERRORS[code] : "oauthFailed";
  return <Banner variant="error">{errorText(m, errorCode)}</Banner>;
}
