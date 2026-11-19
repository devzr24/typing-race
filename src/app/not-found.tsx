import Image from "next/image";
import Link from "next/link";
import { primaryButtonClass } from "@/components/form-field";
import { KeiBubble } from "@/components/ui/kei-bubble";
import { PaperCard } from "@/components/ui/paper-card";
import { Stamp } from "@/components/ui/stamp";
import { getMessages } from "@/i18n/server";
import { homePath } from "@/lib/routes";

export default async function NotFound() {
  const m = await getMessages();
  return <main id="contenu" tabIndex={-1} className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-10">
    <PaperCard tilt={0} className="flex flex-col items-start gap-4">
      <Stamp>{m.fallback.notFoundStamp}</Stamp>
      <h1 className="text-4xl font-semibold">{m.fallback.notFoundTitle}</h1>
      <p>{m.fallback.notFoundDescription}</p>
    </PaperCard>
    <Image src="/characters/kei-reflexion.webp" alt="" width={256} height={256} className="mx-auto h-auto w-48 max-w-full" />
    <KeiBubble label={m.home.kei}>{m.fallback.notFoundHint}</KeiBubble>
    <Link href={homePath()} className={primaryButtonClass}>{m.room.backHome}</Link>
  </main>;
}
