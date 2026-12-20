import { requireSuperAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Badge, Pager, td, th, pageNum, range, safeSearch } from "@/components/admin/table-bits";
import { BlockButton } from "@/components/admin/user-actions";

export const metadata = { title: "Usuários" };

export default async function Page({ searchParams }: { searchParams: { q?: string; page?: string } }) {
  const admin = await requireSuperAdmin();
  const page = pageNum(searchParams.page); const q = safeSearch(searchParams.q);
  const [from, to] = range(page);
  let query = createClient().from("profiles")
    .select("id, full_name, email, role, is_blocked, created_at, subscriptions(tier, status), restaurants(id, menus(id))", { count: "exact" })
    .order("created_at", { ascending: false }).range(from, to);
  if (q) query = query.or(`email.ilike.%${q}%,full_name.ilike.%${q}%`);
  const { data: users, count } = await query;

  return (
    <>
      <PageHeader title="Usuários" />
      <form className="mb-4 flex max-w-md gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Buscar por nome ou e-mail" aria-label="Buscar usuários" className="h-10 w-full rounded-lg border border-ink-200 px-3 text-sm" />
        <button className="h-10 rounded-lg bg-ink-900 px-4 text-sm font-semibold text-white">Buscar</button>
      </form>
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-ink-100"><th className={th}>Usuário</th><th className={th}>Plano</th><th className={th}>Restaurantes</th><th className={th}>Cardápios</th><th className={th}>Cadastro</th><th className={th}>Situação</th><th className={th}><span className="sr-only">Ação</span></th></tr></thead>
          <tbody>
            {users?.map((u) => {
              const subs = (u.subscriptions ?? []) as { tier: string; status: string }[];
              const tier = subs.find((s) => s.status === "active")?.tier ?? "free";
              const rs = (u.restaurants ?? []) as { menus: unknown[] }[];
              return (
                <tr key={u.id} className="border-b border-ink-100 last:border-0">
                  <td className={td}><p className="font-medium">{u.full_name ?? "Sem nome"}</p><p className="text-ink-600">{u.email}</p></td>
                  <td className={`${td} capitalize`}>{tier}</td>
                  <td className={td}>{rs.length}</td>
                  <td className={td}>{rs.reduce((n, r) => n + r.menus.length, 0)}</td>
                  <td className={td}>{new Date(u.created_at).toLocaleDateString("pt-BR")}</td>
                  <td className={td}>{u.is_blocked ? <Badge tone="red">Bloqueado</Badge> : u.role === "super_admin" ? <Badge tone="amber">Super admin</Badge> : <Badge tone="lime">Ativo</Badge>}</td>
                  <td className={td}><BlockButton userId={u.id} blocked={u.is_blocked} disabled={u.id === admin.userId || u.role === "super_admin"} /></td>
                </tr>
              );
            })}
            {!users?.length && <tr><td className={td} colSpan={7}>Nenhum usuário encontrado.</td></tr>}
          </tbody>
        </table>
      </Card>
      <Pager base="/admin/usuarios" page={page} total={count ?? 0} params={{ q }} />
    </>
  );
}
