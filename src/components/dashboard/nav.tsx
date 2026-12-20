"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { LayoutDashboard, Store, BookOpen, Sparkles, QrCode, CreditCard, Settings, ShieldCheck } from "lucide-react";

const items = [
  { href: "/dashboard", label: "Visão geral", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/restaurantes", label: "Restaurantes", icon: Store },
  { href: "/dashboard/cardapios", label: "Cardápios", icon: BookOpen },
  { href: "/dashboard/gerador", label: "Gerador de IA", icon: Sparkles },
  { href: "/dashboard/qrcodes", label: "QR Codes", icon: QrCode },
  { href: "/dashboard/assinatura", label: "Assinatura", icon: CreditCard },
  { href: "/dashboard/configuracoes", label: "Configurações", icon: Settings },
];

export function DashboardNav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const all = isAdmin ? [...items, { href: "/admin", label: "Super admin", icon: ShieldCheck, exact: false }] : items;
  return (
    <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible" aria-label="Principal">
      {all.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={clsx("flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-lime-400 text-ink-900" : "text-ink-200 hover:bg-ink-800 hover:text-white")}>
            <Icon className="h-4 w-4" />{label}
          </Link>
        );
      })}
    </nav>
  );
}
