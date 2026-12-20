import { requireSession } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { DashboardNav } from "@/components/dashboard/nav";
import { LogOut } from "lucide-react";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();

  if (session.isBlocked) {
    return (
      <main className="min-h-screen grid place-items-center p-6">
        <div className="max-w-md text-center space-y-3">
          <h1 className="text-xl font-bold">Conta bloqueada</h1>
          <p className="text-sm text-ink-600">O acesso à sua conta foi suspenso. Entre em contato com o suporte do MenuIA para entender o motivo e regularizar.</p>
          <form action="/auth/logout" method="post"><button className="text-sm font-semibold text-lime-700 hover:underline">Sair</button></form>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="bg-ink-900 p-4 lg:p-5 lg:sticky lg:top-0 lg:h-screen flex flex-col gap-4 lg:gap-8">
        <div className="flex items-center justify-between">
          <Logo href="/dashboard" dark />
          <form action="/auth/logout" method="post" className="lg:hidden">
            <button className="text-ink-200 hover:text-white p-2" aria-label="Sair"><LogOut className="h-5 w-5" /></button>
          </form>
        </div>
        <DashboardNav isAdmin={session.role === "super_admin"} />
        <div className="mt-auto hidden lg:block border-t border-ink-800 pt-4">
          <p className="truncate text-sm text-white">{session.fullName ?? "Minha conta"}</p>
          <p className="truncate text-xs text-ink-400">{session.email}</p>
          <form action="/auth/logout" method="post" className="mt-3">
            <button className="flex items-center gap-2 text-sm text-ink-200 hover:text-white"><LogOut className="h-4 w-4" />Sair</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 p-5 sm:p-8 max-w-6xl w-full">{children}</main>
    </div>
  );
}
