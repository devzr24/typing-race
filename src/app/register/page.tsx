import { hasPendingInvitation, homePath, safeNextPath, loginPath } from "@/lib/routes";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Banner } from "@/components/ui/banner";
import { KeiBubble } from "@/components/ui/kei-bubble";
import { Panel } from "@/components/ui/panel";
import { Stamp } from "@/components/ui/stamp";
import { getMessages } from "@/i18n/server";
import { RegisterForm } from "./register-form";

export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages();
  return { title: `${m.register.title} — ${m.app.name}` };
}

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const next = safeNextPath((await searchParams).next);
  const session = await auth();
  if (session && !session.user.isGuest) redirect(next);
  const m = await getMessages();
  return (
    <main id="contenu" tabIndex={-1} className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-10">
      <Panel className="flex flex-col gap-4">
        <div><Stamp>{m.register.file}</Stamp></div>
        <h1 className="text-4xl font-semibold">{m.register.title}</h1>
        <p className="text-sm">{m.register.noEmail}</p>
        {hasPendingInvitation(next) ? <Banner>{m.login.nextHint}</Banner> : next !== homePath() ? <Banner>{m.login.returnHint}</Banner> : null}
        <RegisterForm next={next} />
      </Panel>
      <p className="text-sm">
        {m.register.haveAccount}{" "}
        <Link href={loginPath(next)} className="underline">
          {m.register.login}
        </Link>
      </p>
      <KeiBubble label={m.home.kei}>{m.register.keiHint}</KeiBubble>
    </main>
  );
}
