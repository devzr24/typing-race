import Image from "next/image";

export function KeiBubble({ label, children }: { label: string; children: string }) {
  return <aside aria-label={label} className="flex min-w-0 items-start gap-3">
    <Image src="/characters/kei-icone.webp" width={48} height={48} alt="" className="shrink-0" />
    <p className="min-w-0 break-words rounded-xl rounded-tl-none border border-mist bg-card p-3 text-ink">
      <span className="mb-1 block font-semibold">{label}</span>
      {children}
    </p>
  </aside>;
}
