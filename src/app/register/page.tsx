import { hasPendingInvitation, homePath, safeNextPath, loginPath } from "@/lib/routes";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Banner } from "@/components/ui/banner";
import { KeiBubble } from "@/components/ui/kei-bubble";
import { PaperCard } from "@/components/ui/paper-card";
import { Stamp } from "@/components/ui/stamp";
import { getMessages } from "@/i18n/server";
import { RegisterForm } from "./register-form";

export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages();
  return { title: `${m.register.title} — ${m.app.name}` };
}

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const next = safeNextPath((await searchParams).next);
  if (await auth()) redirect(next);
  const m = await getMessages();
  return (
    <main id="contenu" tabIndex={-1} className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-10">
      <PaperCard tilt={0} className="flex flex-col gap-4">
        <div><Stamp>{m.register.file}</Stamp></div>
        <h1 className="text-4xl font-semibold">{m.register.title}</h1>
        <p className="text-sm">{m.register.noEmail}</p>
        {hasPendingInvitation(next) ? <Banner>{m.login.nextHint}</Banner> : next !== homePath() ? <Banner>{m.login.returnHint}</Banner> : null}
        <div className="rounded-xl bg-card p-4 text-ink"><RegisterForm next={next} /></div>
      </PaperCard>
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
