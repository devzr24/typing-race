"use client";

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { KeiBubble } from "@/components/ui/kei-bubble";
import { PaperCard } from "@/components/ui/paper-card";
import { Stamp } from "@/components/ui/stamp";
import { useI18n } from "@/i18n/client";
import { homePath } from "@/lib/routes";

// retry() relit le contenu serveur (reset() ne ferait que réafficher l'erreur en cache).
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const { m } = useI18n();
  return <main id="contenu" tabIndex={-1} className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-10">
    <PaperCard tilt={0} className="flex flex-col items-start gap-4">
      <Stamp>{m.fallback.errorStamp}</Stamp>
      <h1 className="text-4xl font-semibold">{m.fallback.errorTitle}</h1>
      <p role="alert">{m.fallback.errorDescription}</p>
    </PaperCard>
    <Image src="/characters/kei-surpris.webp" alt="" width={256} height={256} className="mx-auto h-auto w-48 max-w-full" />
    <KeiBubble label={m.home.kei}>{m.fallback.errorHint}</KeiBubble>
    <Button variant="primary" onClick={() => retry()}>{m.fallback.retry}</Button>
    <Link href={homePath()} className="min-h-11 py-2 text-center underline">{m.room.backHome}</Link>
  </main>;
}
