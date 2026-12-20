"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const items = [
  { href: "/admin", label: "Métricas", exact: true }, { href: "/admin/usuarios", label: "Usuários" },
  { href: "/admin/restaurantes", label: "Restaurantes" }, { href: "/admin/assinaturas", label: "Assinaturas" },
  { href: "/admin/pagamentos", label: "Pagamentos" }, { href: "/admin/planos", label: "Planos" },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible" aria-label="Super admin">
      {items.map((i) => {
        const active = i.exact ? path === i.href : path.startsWith(i.href);
        return <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}
          className={clsx("shrink-0 rounded-lg px-3 py-2 text-sm font-medium", active ? "bg-lime-400 text-ink-900" : "text-ink-200 hover:bg-ink-800 hover:text-white")}>{i.label}</Link>;
      })}
    </nav>
  );
}
