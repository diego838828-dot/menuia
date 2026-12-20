import Link from "next/link";

export function Logo({ href = "/", dark = false }: { href?: string; dark?: boolean }) {
  return (
    <Link href={href} className={`flex items-center gap-2 font-bold text-xl tracking-tight ${dark ? "text-white" : "text-ink-900"}`}>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-lime-400 text-ink-900 text-sm font-black">M</span>
      <span>Menu<span className="text-lime-500">IA</span></span>
    </Link>
  );
}
