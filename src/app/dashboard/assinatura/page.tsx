import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { PlanCards, type PlanView } from "@/components/dashboard/plan-cards";
import { formatBRL } from "@/lib/money";

export const metadata = { title: "Assinatura" };

const STATUS: Record<string, string> = { approved: "Aprovado", pending: "Pendente", rejected: "Recusado", refunded: "Estornado", cancelled: "Cancelado" };

export default async function Page({ searchParams }: { searchParams: { retorno?: string } }) {
  const s = await requireSession();
  const db = createClient();
  const [{ data: plans }, { data: sub }, { data: payments }] = await Promise.all([
    db.from("plans").select("tier, name, price_cents, features").order("price_cents"),
    db.from("subscriptions").select("tier, status, mp_preapproval_id, current_period_end").eq("user_id", s.userId).eq("status", "active").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    db.from("payments").select("id, tier, amount_cents, status, created_at").eq("user_id", s.userId).order("created_at", { ascending: false }).limit(20),
  ]);

  const views: PlanView[] = (plans ?? []).map((p) => ({ tier: p.tier, name: p.name, priceCents: p.price_cents, features: Array.isArray(p.features) ? (p.features as string[]) : [] }));
  const expired = sub?.current_period_end && new Date(sub.current_period_end) < new Date();
  const current = (sub && !expired ? sub.tier : "free") as PlanView["tier"];

  return (
    <>
      <PageHeader title="Assinatura" description="Seu plano só muda depois que o Mercado Pago confirma o pagamento ao nosso servidor." />

      {searchParams.retorno && (
        <p className="mb-6 rounded-lg border border-lime-300 bg-lime-50 p-4 text-sm" role="status">
          Recebemos seu retorno do Mercado Pago. A liberação do plano acontece assim que o pagamento for confirmado, normalmente em poucos minutos. Atualize esta página para conferir.
        </p>
      )}

      {sub?.current_period_end && current !== "free" && (
        <p className="mb-6 text-sm text-ink-600">Próxima renovação: {new Date(sub.current_period_end).toLocaleDateString("pt-BR")}</p>
      )}

      <PlanCards plans={views} current={current} canCancel={current !== "free" && !!sub?.mp_preapproval_id} />

      <h2 className="mb-3 mt-12 text-lg font-semibold">Histórico de pagamentos</h2>
      {!payments?.length ? (
        <p className="text-sm text-ink-600">Nenhum pagamento registrado.</p>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-ink-100 text-left text-ink-600"><th className="p-3 font-medium">Data</th><th className="p-3 font-medium">Plano</th><th className="p-3 font-medium">Valor</th><th className="p-3 font-medium">Situação</th></tr></thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-b border-ink-100 last:border-0">
                  <td className="p-3">{new Date(p.created_at).toLocaleDateString("pt-BR")}</td>
                  <td className="p-3 capitalize">{p.tier}</td>
                  <td className="p-3">{formatBRL(p.amount_cents)}</td>
                  <td className="p-3">{STATUS[p.status] ?? p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}
