"use client";

import { useActionState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useI18n } from "@/i18n/client";
import { errorText, format } from "@/i18n/format";
import { register, type FormState } from "@/lib/auth/actions";
import { PASSWORD_MAX_LENGTH, USERNAME_MAX_LENGTH } from "@/lib/auth/limits";

const initialState: FormState = {};

export function RegisterForm({ next }: { next: string }) {
  const { m } = useI18n();
  const [state, action, pending] = useActionState(register, initialState);
  const fieldError = (name: keyof NonNullable<FormState["fieldErrors"]>) => {
    const code = state.fieldErrors?.[name];
    return code && errorText(m, code);
  };
  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      <input type="hidden" name="next" value={next} />
      {state.error ? <Banner variant="error">{errorText(m, state.error)}</Banner> : null}
      <Field
        id="username"
        label={m.register.username}
        autoComplete="username"
        spellCheck={false}
        autoCapitalize="none"
        required
        maxLength={USERNAME_MAX_LENGTH}
        hint={format(m.register.usernameHint)}
        defaultValue={state.values?.username}
        error={fieldError("username")}
      />
      <Field
        id="password"
        label={m.register.password}
        type="password"
        autoComplete="new-password"
        required
        maxLength={PASSWORD_MAX_LENGTH}
        hint={format(m.register.passwordHint)}
        error={fieldError("password")}
      />
      <Field
        id="confirm"
        label={m.register.confirm}
        type="password"
        autoComplete="new-password"
        required
        error={fieldError("confirm")}
      />
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? m.register.submitting : m.register.submit}
      </Button>
    </form>
  );
}
