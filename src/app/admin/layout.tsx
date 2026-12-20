import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { AdminNav } from "@/components/admin/admin-nav";

export const metadata = { title: { default: "Super admin", template: "%s | Super admin" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await requireSuperAdmin(); // não-admin é redirecionado ao dashboard
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[230px_1fr]">
      <aside className="flex flex-col gap-4 bg-ink-900 p-4 lg:sticky lg:top-0 lg:h-screen lg:gap-8 lg:p-5">
        <Logo href="/admin" dark />
        <AdminNav />
        <div className="mt-auto hidden border-t border-ink-800 pt-4 text-sm lg:block">
          <p className="truncate text-xs text-ink-400">{s.email}</p>
          <Link href="/dashboard" className="mt-2 inline-block text-ink-200 hover:text-white">Voltar ao painel</Link>
        </div>
      </aside>
      <main className="min-w-0 w-full max-w-7xl p-5 sm:p-8">{children}</main>
    </div>
  );
}
