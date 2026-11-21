import { hasPendingInvitation, homePath, safeNextPath, registerPath } from "@/lib/routes";
import type { Metadata } from "next";
import { TextLink } from "@/components/ui/text-link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/auth";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { KeiBubble } from "@/components/ui/kei-bubble";
import { Panel } from "@/components/ui/panel";
import { Stamp } from "@/components/ui/stamp";
import { Tabs } from "@/components/ui/tabs";
import { getMessages } from "@/i18n/server";
import { signInWithProvider } from "@/lib/auth/actions";
import { GuestForm, OAuthErrorMessage, PasswordLoginForm } from "./login-forms";

export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages();
  return { title: `${m.login.title} — ${m.app.name}` };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { error, next: rawNext } = await searchParams;
  const next = safeNextPath(rawNext);
  const session = await auth();
  if (error === undefined && session && !session.user.isGuest) redirect(next);
  const m = await getMessages();
  const providers = [
    { id: "github", label: m.login.github },
    { id: "discord", label: m.login.discord },
  ];

  return (
    <main id="contenu" tabIndex={-1} className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-10">
      <div><Stamp>{m.home.agency}</Stamp></div>
      <h1 className="text-4xl font-semibold">{m.login.title}</h1>
      {hasPendingInvitation(next) ? <Banner>{m.login.nextHint}</Banner> : next !== homePath() ? <Banner>{m.login.returnHint}</Banner> : null}

      <Suspense>
        <OAuthErrorMessage />
      </Suspense>

      <Tabs label={m.login.methods} items={[
        { value: "account", label: m.login.accountTab, content: <Panel className="flex flex-col gap-5">
          <PasswordLoginForm next={next} />
          <div className="flex items-center gap-3 text-sm text-mist">
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
            {m.login.or}
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-3">
            {providers.map((provider) => (
              <form key={provider.id} action={signInWithProvider}>
                <input type="hidden" name="next" value={next} />
                <input type="hidden" name="provider" value={provider.id} />
                <Button type="submit" className="w-full">
                  {provider.label}
                </Button>
              </form>
            ))}
          </div>
        </Panel> },
        { value: "guest", label: m.login.guestTab, content: <Panel className="flex flex-col gap-4">
          <p className="text-sm text-mist">{m.login.guestHint}</p>
          <GuestForm next={next} />
        </Panel> },
      ]} />
      <p className="text-sm">
        {m.login.noAccount}{" "}
        <TextLink href={registerPath(next)}>
          {m.login.createAccount}
        </TextLink>
      </p>
      <KeiBubble label={m.home.kei}>{m.login.keiHint}</KeiBubble>
    </main>
  );
}
