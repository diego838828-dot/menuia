import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { formatBRL } from "@/lib/money";

export const metadata = { title: "Métricas" };

type Metrics = Record<"users" | "new_users_30d" | "blocked_users" | "restaurants" | "menus" | "published_menus" | "products" | "active_pro" | "active_premium" | "mrr_cents" | "revenue_30d_cents" | "ai_generations_30d", number>;

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return <Card className="p-5"><p className="text-sm text-ink-600">{label}</p><p className="mt-1 text-3xl font-bold">{value}</p>{note && <p className="mt-1 text-xs text-ink-400">{note}</p>}</Card>;
}

export default async function Page() {
  const { data, error } = await createClient().rpc("admin_metrics");
  if (error || !data) return <><PageHeader title="Métricas" /><p className="text-sm text-red-600" role="alert">Não foi possível carregar as métricas. Confirme que a migration 0002 foi executada.</p></>;
  const m = data as Metrics;
  const n = (v: number) => v.toLocaleString("pt-BR");

  return (
    <>
      <PageHeader title="Métricas gerais" description="Números calculados direto no banco de dados." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Usuários" value={n(m.users)} note={`${n(m.new_users_30d)} nos últimos 30 dias`} />
        <Stat label="Contas bloqueadas" value={n(m.blocked_users)} />
        <Stat label="Restaurantes" value={n(m.restaurants)} />
        <Stat label="Cardápios" value={n(m.menus)} note={`${n(m.published_menus)} publicados`} />
        <Stat label="Produtos" value={n(m.products)} />
        <Stat label="Assinantes Pro" value={n(m.active_pro)} />
        <Stat label="Assinantes Premium" value={n(m.active_premium)} />
        <Stat label="Gerações de IA (30 dias)" value={n(m.ai_generations_30d)} />
        <Stat label="Receita recorrente mensal" value={formatBRL(m.mrr_cents)} note="Somente assinaturas pagas pelo Mercado Pago" />
        <Stat label="Pagamentos aprovados (30 dias)" value={formatBRL(m.revenue_30d_cents)} />
      </div>
    </>
  );
}
