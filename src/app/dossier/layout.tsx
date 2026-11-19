import { NavigationLink } from "@/components/header-navigation";
import { getMessages } from "@/i18n/server";
import { historyPath, profilePath } from "@/lib/routes";

export default async function DossierLayout({ children }: LayoutProps<"/dossier">) {
  const m = await getMessages();
  return <>
    <nav aria-label={m.header.file} className="mx-auto flex w-full max-w-5xl gap-1 border-b border-line px-4 pt-6">
      <NavigationLink href={profilePath()} className="dossier-tab">{m.profile.title}</NavigationLink>
      <NavigationLink href={historyPath()} className="dossier-tab">{m.history.archives}</NavigationLink>
    </nav>
    {children}
  </>;
}
