import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Badge, Pager, td, th, pageNum, range } from "@/components/admin/table-bits";
import { PlanSelect } from "@/components/admin/user-actions";

export const metadata = { title: "Assinaturas" };
const STATUS: Record<string, [string, "lime" | "gray" | "red" | "amber"]> = {
  active: ["Ativa", "lime"], pending: ["Pendente", "amber"], past_due: ["Em atraso", "red"], cancelled: ["Cancelada", "gray"], expired: ["Expirada", "gray"],
};

export default async function Page({ searchParams }: { searchParams: { status?: string; page?: string } }) {
  const page = pageNum(searchParams.page); const [from, to] = range(page);
  const status = searchParams.status && STATUS[searchParams.status] ? searchParams.status : undefined;
  let query = createClient().from("subscriptions")
    .select("id, user_id, tier, status, mp_preapproval_id, current_period_end, created_at, user:profiles(email, full_name)", { count: "exact" })
    .order("created_at", { ascending: false }).range(from, to);
  if (status) query = query.eq("status", status);
  const { data: rows, count } = await query;

  return (
    <>
      <PageHeader title="Assinaturas" description="Alterar o plano aqui é uma concessão manual: cancela a cobrança recorrente atual e fica registrado no log de auditoria." />
      <nav className="mb-4 flex flex-wrap gap-2" aria-label="Filtrar por situação">
        {[["", "Todas"], ...Object.entries(STATUS).map(([k, v]) => [k, v[0]])].map(([k, label]) => (
          <a key={k} href={k ? `?status=${k}` : "?"} aria-current={(status ?? "") === k ? "true" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${(status ?? "") === k ? "border-lime-500 bg-lime-100 font-medium" : "border-ink-200"}`}>{label}</a>
        ))}
      </nav>
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-ink-100"><th className={th}>Usuário</th><th className={th}>Plano</th><th className={th}>Situação</th><th className={th}>Origem</th><th className={th}>Renovação</th><th className={th}>Criada em</th></tr></thead>
          <tbody>
            {rows?.map((s) => {
              const u = s.user as unknown as { email: string; full_name: string | null } | null;
              const [label, tone] = STATUS[s.status] ?? [s.status, "gray" as const];
              return (
                <tr key={s.id} className="border-b border-ink-100 last:border-0">
                  <td className={td}><p className="font-medium">{u?.full_name ?? "Sem nome"}</p><p className="text-ink-600">{u?.email}</p></td>
                  <td className={td}>{s.status === "active" ? <PlanSelect userId={s.user_id} current={s.tier} /> : <span className="capitalize">{s.tier}</span>}</td>
                  <td className={td}><Badge tone={tone}>{label}</Badge></td>
                  <td className={td}>{s.mp_preapproval_id ? "Mercado Pago" : s.tier === "free" ? "Padrão" : "Manual"}</td>
                  <td className={td}>{s.current_period_end ? new Date(s.current_period_end).toLocaleDateString("pt-BR") : "-"}</td>
                  <td className={td}>{new Date(s.created_at).toLocaleDateString("pt-BR")}</td>
                </tr>
              );
            })}
            {!rows?.length && <tr><td className={td} colSpan={6}>Nenhuma assinatura encontrada.</td></tr>}
          </tbody>
        </table>
      </Card>
      <Pager base="/admin/assinaturas" page={page} total={count ?? 0} params={{ status }} />
    </>
  );
}
