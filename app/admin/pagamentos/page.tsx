import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Badge, Pager, td, th, pageNum, range } from "@/components/admin/table-bits";
import { formatBRL } from "@/lib/money";

export const metadata = { title: "Pagamentos" };
const STATUS: Record<string, [string, "lime" | "gray" | "red" | "amber"]> = {
  approved: ["Aprovado", "lime"], pending: ["Pendente", "amber"], rejected: ["Recusado", "red"], refunded: ["Estornado", "gray"], cancelled: ["Cancelado", "gray"],
};

export default async function Page({ searchParams }: { searchParams: { status?: string; page?: string } }) {
  const page = pageNum(searchParams.page); const [from, to] = range(page);
  const status = searchParams.status && STATUS[searchParams.status] ? searchParams.status : undefined;
  let query = createClient().from("payments")
    .select("id, mp_payment_id, tier, amount_cents, status, created_at, user:profiles(email)", { count: "exact" })
    .order("created_at", { ascending: false }).range(from, to);
  if (status) query = query.eq("status", status);
  const { data: rows, count } = await query;

  return (
    <>
      <PageHeader title="Pagamentos" description="Registros gravados pelo servidor a partir das notificações confirmadas do Mercado Pago." />
      <nav className="mb-4 flex flex-wrap gap-2" aria-label="Filtrar por situação">
        {[["", "Todos"], ...Object.entries(STATUS).map(([k, v]) => [k, v[0]])].map(([k, label]) => (
          <a key={k} href={k ? `?status=${k}` : "?"} aria-current={(status ?? "") === k ? "true" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${(status ?? "") === k ? "border-lime-500 bg-lime-100 font-medium" : "border-ink-200"}`}>{label}</a>
        ))}
      </nav>
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-ink-100"><th className={th}>Data</th><th className={th}>Usuário</th><th className={th}>Plano</th><th className={th}>Valor</th><th className={th}>Situação</th><th className={th}>ID Mercado Pago</th></tr></thead>
          <tbody>
            {rows?.map((p) => {
              const [label, tone] = STATUS[p.status] ?? [p.status, "gray" as const];
              return (
                <tr key={p.id} className="border-b border-ink-100 last:border-0">
                  <td className={td}>{new Date(p.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</td>
                  <td className={td}>{(p.user as unknown as { email: string } | null)?.email}</td>
                  <td className={`${td} capitalize`}>{p.tier}</td><td className={td}>{formatBRL(p.amount_cents)}</td>
                  <td className={td}><Badge tone={tone}>{label}</Badge></td><td className={`${td} font-mono text-xs`}>{p.mp_payment_id}</td>
                </tr>
              );
            })}
            {!rows?.length && <tr><td className={td} colSpan={6}>Nenhum pagamento registrado.</td></tr>}
          </tbody>
        </table>
      </Card>
      <Pager base="/admin/pagamentos" page={page} total={count ?? 0} params={{ status }} />
    </>
  );
}
