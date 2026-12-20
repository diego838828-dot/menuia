import Link from "next/link";
import { Menu } from "lucide-react";
import { Logo } from "@/components/logo";
import { linkButtonClass } from "@/components/ui/button";

const links = [
  { href: "#como-funciona", label: "Como funciona" }, { href: "#recursos", label: "Benefícios" },
  { href: "#planos", label: "Planos" }, { href: "#faq", label: "Perguntas" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-ink-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Logo />
        <nav className="hidden items-center gap-7 md:flex" aria-label="Principal">
          {links.map((l) => <a key={l.href} href={l.href} className="text-sm font-medium text-ink-600 hover:text-ink-900">{l.label}</a>)}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <Link href="/login" className="text-sm font-medium text-ink-800 hover:underline">Entrar</Link>
          <Link href="/cadastro" className={linkButtonClass("primary", "md")}>Começar gratuitamente</Link>
        </div>
        {/* Menu móvel sem JavaScript */}
        <details className="relative md:hidden">
          <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg hover:bg-ink-50" aria-label="Abrir menu"><Menu className="h-5 w-5" /></summary>
          <div className="absolute right-0 mt-2 w-64 space-y-1 rounded-xl border border-ink-100 bg-white p-3 shadow-lg">
            {links.map((l) => <a key={l.href} href={l.href} className="block rounded-lg px-3 py-2 text-sm font-medium hover:bg-ink-50">{l.label}</a>)}
            <Link href="/login" className="block rounded-lg px-3 py-2 text-sm font-medium hover:bg-ink-50">Entrar</Link>
            <Link href="/cadastro" className={`${linkButtonClass("primary", "md")} w-full`}>Começar gratuitamente</Link>
          </div>
        </details>
      </div>
    </header>
  );
}
