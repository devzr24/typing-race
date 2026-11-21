"use client";

import { invitePath, loginPath, registerPath, roomPath, roomsPath } from "@/lib/routes";
import Link from "next/link";
import { useActionState } from "react";
import { buttonClass, inputClass } from "@/components/form-field";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { CodeField } from "@/components/ui/code-field";
import { useI18n } from "@/i18n/client";
import { errorText, format } from "@/i18n/format";
import { createRoomAction, joinInviteAction, joinRoomAction, quickJoinAction, type RoomFormState } from "@/lib/rooms/actions";
import { ROOM_CODE_LENGTH } from "@/lib/rooms/code";

const initialState: RoomFormState = {};

function LeaveAndJoin({ state, pending }: { state: RoomFormState; pending: boolean }) {
  const { m } = useI18n();
  return state.currentCode ? <Button type="submit" name="leaveCurrent" value="true" disabled={pending}>
    {format(m.home.leaveAndJoin, { code: state.currentCode })}
  </Button> : null;
}

function GuestAccountLinks() {
  const { m } = useI18n();
  return <div className="flex flex-col items-start gap-3">
    <p className="text-sm text-mist">{m.home.guestHint}</p>
    <Link href={registerPath(roomsPath())} className={buttonClass}>{m.home.createAccount}</Link>
    <Link href={loginPath(roomsPath())} className={buttonClass}>{m.home.logIn}</Link>
  </div>;
}

function LoginHint({ state, next = roomsPath() }: { state: RoomFormState; next?: string }) {
  const { m } = useI18n();
  if (state.error === "guestCannotCreateRoom") return <GuestAccountLinks />;
  if (state.error !== "loginRequired") return null;
  return (
    <Link href={loginPath(next)} className="text-sm underline">
      {m.home.goToLogin}
    </Link>
  );
}

export function CreateRoomForm({ canCreate, isGuest = false }: { canCreate: boolean; isGuest?: boolean }) {
  const { m } = useI18n();
  const [state, action, pending] = useActionState(createRoomAction, initialState);
  if (!canCreate) {
    if (isGuest) return <GuestAccountLinks />;
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-mist">{m.home.accountRequired}</p>
        <Link href={loginPath(roomsPath())} className={buttonClass}>{m.home.goToLogin}</Link>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-3">
      {state.error ? <Banner variant="error">{errorText(m, state.error)}</Banner> : null}
      <LoginHint state={state} />
      <LeaveAndJoin state={state} pending={pending} />
      <fieldset className="flex flex-wrap gap-x-5 gap-y-1" disabled={pending}>
        <legend className="mb-2 text-sm font-medium">{m.home.hostRole}</legend>
        <label className="flex min-h-11 items-center gap-2">
          <input className="accent-cyan" type="radio" name="role" value="participant" defaultChecked />
          {m.home.participant}
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input className="accent-cyan" type="radio" name="role" value="spectator" />
          {m.home.spectatorOnly}
        </label>
      </fieldset>
      <Button type="submit" disabled={pending}>
        {pending ? m.home.creating : m.home.createRoom}
      </Button>
    </form>
  );
}

export function JoinRoomForm({ code, initialState: state = initialState }: { code?: string; initialState?: RoomFormState } = {}) {
  const { m } = useI18n();
  const [result, action, pending] = useActionState(joinRoomAction, state);
  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      {result.error ? <Banner variant="error">{errorText(m, result.error)}</Banner> : null}
      <LoginHint state={result} next={roomPath(result.values?.code ?? code ?? "")} />
      <LeaveAndJoin state={result} pending={pending} />
      <CodeField
        id="code"
        label={m.home.joinLabel}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={ROOM_CODE_LENGTH + 2}
        placeholder={m.home.joinPlaceholder}
        defaultValue={result.values?.code ?? code}
      />
      <label className="flex min-h-11 items-center gap-2 text-sm"><input className="accent-cyan" type="checkbox" name="spectator" value="true" />{m.room.joinSpectator}</label>
      <Button type="submit" disabled={pending}>
        {pending ? m.home.joining : m.home.join}
      </Button>
    </form>
  );
}

/** Accueil : une ligne compacte « Tu as un code ? » (JOIN-01), sans panneau ni case spectateur. */
export function HomeJoinForm() {
  const { m } = useI18n();
  const [result, action, pending] = useActionState(joinRoomAction, initialState);
  return (
    <form action={action} className="flex min-w-0 flex-col gap-2" noValidate>
      {result.error ? <Banner variant="error">{errorText(m, result.error)}</Banner> : null}
      <LoginHint state={result} next={roomPath(result.values?.code ?? "")} />
      <LeaveAndJoin state={result} pending={pending} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <label htmlFor="home-code" className="font-mono text-sm uppercase tracking-widest">{m.home.codeQuestion}</label>
        <input
          id="home-code"
          name="code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={ROOM_CODE_LENGTH + 2}
          placeholder={m.home.joinPlaceholder}
          defaultValue={result.values?.code}
          className={`${inputClass} min-h-11 w-44 min-w-0 font-mono uppercase tracking-widest`}
        />
        <Button type="submit" disabled={pending}>{pending ? m.home.joining : m.home.join}</Button>
      </div>
    </form>
  );
}

export function QuickRaceForm({ canCreate, isGuest = false }: { canCreate: boolean; isGuest?: boolean }) {
  const { m } = useI18n();
  const [state, action, pending] = useActionState(quickJoinAction, initialState);
  const [createState, createAction, creating] = useActionState(createRoomAction, initialState);
  return <section className="flex flex-col gap-3">
    <form action={action} className="flex flex-col gap-3">
      {state.error ? <Banner variant="error">{errorText(m, state.error)}</Banner> : null}
      <LoginHint state={state} />
      <LeaveAndJoin state={state} pending={pending} />
      <Button type="submit" variant="hero" disabled={pending}>{m.lobby.quickRace}</Button>
    </form>
    {state.error === "noPublicRoom" && isGuest ? <GuestAccountLinks /> : null}
    {state.error === "noPublicRoom" && canCreate ? <form action={createAction} className="flex flex-col gap-3">
      <input type="hidden" name="role" value="participant" />
      {createState.error ? <Banner variant="error">{errorText(m, createState.error)}</Banner> : null}
      <LeaveAndJoin state={createState} pending={creating} />
      <Button type="submit" disabled={creating}>{m.lobby.createPublic}</Button>
    </form> : null}
  </section>;
}

export function InviteJoinForm({ token, initialState: state }: { token: string; initialState: RoomFormState }) {
  const { m } = useI18n();
  const [result, action, pending] = useActionState(joinInviteAction, state);
  return <form action={action} className="flex flex-col gap-3">
    <input type="hidden" name="token" value={token} />
    {result.error ? <Banner variant="error">{errorText(m, result.error)}</Banner> : null}
    <LoginHint state={result} next={invitePath(token)} />
    <LeaveAndJoin state={result} pending={pending} />
    <label className="flex min-h-11 items-center gap-2"><input className="accent-cyan" type="checkbox" name="spectator" value="true" />{m.room.joinSpectator}</label>
    <Button type="submit" variant="primary" disabled={pending}>{m.home.join}</Button>
  </form>;
}
