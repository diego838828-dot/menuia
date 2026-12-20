import Link from "next/link";
import { Logo } from "@/components/logo";

export function Footer() {
  return (
    <footer className="border-t border-ink-800 bg-ink-900 text-ink-200">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1.5fr_1fr_1fr]">
        <div><Logo dark /><p className="mt-3 max-w-xs text-sm">Inteligência que transforma cardápios em vendas.</p></div>
        <nav aria-label="Produto"><p className="text-sm font-semibold text-white">Produto</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><a href="#como-funciona" className="hover:text-white">Como funciona</a></li><li><a href="#recursos" className="hover:text-white">Benefícios</a></li>
            <li><a href="#planos" className="hover:text-white">Planos</a></li><li><a href="#faq" className="hover:text-white">Perguntas frequentes</a></li>
          </ul></nav>
        <nav aria-label="Conta"><p className="text-sm font-semibold text-white">Conta</p>
          <ul className="mt-3 space-y-2 text-sm"><li><Link href="/cadastro" className="hover:text-white">Criar conta gratuita</Link></li><li><Link href="/login" className="hover:text-white">Entrar</Link></li><li><Link href="/recuperar-senha" className="hover:text-white">Recuperar senha</Link></li></ul></nav>
      </div>
      <div className="border-t border-ink-800 py-5 text-center text-xs text-ink-400">© {new Date().getFullYear()} MenuIA. Todos os direitos reservados.</div>
    </footer>
  );
}
