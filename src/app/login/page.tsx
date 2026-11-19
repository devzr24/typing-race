import { hasPendingInvitation, homePath, safeNextPath, registerPath } from "@/lib/routes";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/auth";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { KeiBubble } from "@/components/ui/kei-bubble";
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
  if (error === undefined && await auth()) redirect(next);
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
        { value: "account", label: m.login.accountTab, content: <div className="flex flex-col gap-5 rounded-xl bg-card p-4 text-ink">
          <PasswordLoginForm next={next} />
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
        </div> },
        { value: "guest", label: m.login.guestTab, content: <div className="flex flex-col gap-4 rounded-xl bg-card p-4 text-ink">
          <p className="text-sm text-mist">{m.login.guestHint}</p>
          <GuestForm next={next} />
        </div> },
      ]} />
      <p className="text-sm">
        {m.login.noAccount}{" "}
        <Link href={registerPath(next)} className="underline">
          {m.login.createAccount}
        </Link>
      </p>
      <KeiBubble label={m.home.kei}>{m.login.keiHint}</KeiBubble>
    </main>
  );
}
