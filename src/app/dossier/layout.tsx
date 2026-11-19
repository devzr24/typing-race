import Image from "next/image";
import { NavigationLink } from "@/components/header-navigation";
import { Stamp } from "@/components/ui/stamp";
import { getMessages } from "@/i18n/server";
import { historyPath, profilePath } from "@/lib/routes";

export default async function DossierLayout({ children }: LayoutProps<"/dossier">) {
  const m = await getMessages();
  return <>
    <div className="relative mx-auto mt-4 w-full max-w-5xl bg-night">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <Image src="/decors/decor-bureau-nuit.webp" fill sizes="(max-width: 1024px) 100vw, 1024px" alt="" className="object-cover opacity-10" />
      </div>
      <div className="relative flex flex-wrap items-center justify-between gap-4 px-6 pt-8 pb-12">
        <p className="font-display text-3xl font-extrabold uppercase text-ink sm:text-4xl">{m.dossier.personalFile}</p>
        <Stamp>{m.dossier.confidential}</Stamp>
      </div>
    </div>
    <nav aria-label={m.header.file} className="relative z-10 mx-auto -mt-6 flex w-full max-w-5xl gap-1 border-b border-line px-4">
      <NavigationLink href={profilePath()} className="dossier-tab">{m.profile.title}</NavigationLink>
      <NavigationLink href={historyPath()} className="dossier-tab">{m.history.archives}</NavigationLink>
    </nav>
    <div className="mx-auto w-full max-w-5xl border-x border-b border-line bg-night">{children}</div>
  </>;
}
