import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, EmptyState } from "@/components/ui/card";
import { linkButtonClass } from "@/components/ui/button";

export const metadata = { title: "Visão geral" };

function Meter({ label, used, max }: { label: string; used: number; max: number }) {
  const pct = Math.min(100, Math.round((used / Math.max(max, 1)) * 100));
  return (
    <Card className="p-5">
      <div className="flex items-baseline justify-between text-sm"><span className="text-ink-600">{label}</span><span className="font-semibold">{used} de {max}</span></div>
      <div className="mt-3 h-2 rounded-full bg-ink-100" role="progressbar" aria-valuenow={used} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
        <div className={`h-2 rounded-full ${pct >= 90 ? "bg-red-500" : "bg-lime-500"}`} style={{ width: `${pct}%` }} />
      </div>
    </Card>
  );
}

export default async function Page() {
  const session = await requireSession();
  const supabase = createClient();
  const monthStart = new Date(); monthStart.setUTCDate(1); monthStart.setUTCHours(0, 0, 0, 0);

  const [{ data: tier }, restaurants, menus, products, ai] = await Promise.all([
    supabase.rpc("user_tier", { uid: session.userId }),
    supabase.from("restaurants").select("id", { count: "exact", head: true }).eq("owner_id", session.userId),
    supabase.from("menus").select("id, restaurants!inner(owner_id)", { count: "exact", head: true }).eq("restaurants.owner_id", session.userId),
    supabase.from("products").select("id, menus!inner(restaurants!inner(owner_id))", { count: "exact", head: true }).eq("menus.restaurants.owner_id", session.userId),
    supabase.from("ai_generations").select("id", { count: "exact", head: true }).eq("user_id", session.userId).eq("status", "success").gte("created_at", monthStart.toISOString()),
  ]);
  const { data: plan } = await supabase.from("plans").select("*").eq("tier", tier ?? "free").single();

  const restaurantCount = restaurants.count ?? 0;

  return (
    <>
      <PageHeader title={`Olá, ${session.fullName?.split(" ")[0] ?? "bem-vindo"}`}
        description={`Você está no plano ${plan?.name ?? "Gratuito"}.`}
        action={<Link href="/dashboard/assinatura" className={linkButtonClass("outline")}>Ver plano</Link>} />

      {restaurantCount === 0 ? (
        <EmptyState title="Cadastre seu primeiro restaurante"
          text="Ele define o endereço público do cardápio, o logo e o número de WhatsApp para pedidos."
          action={<Link href="/dashboard/restaurantes/novo" className={linkButtonClass()}>Cadastrar restaurante</Link>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Meter label="Cardápios" used={menus.count ?? 0} max={plan?.max_menus ?? 1} />
          <Meter label="Produtos" used={products.count ?? 0} max={plan?.max_products ?? 10} />
          <Meter label="Gerações de IA neste mês" used={ai.count ?? 0} max={plan?.ai_generations_per_month ?? 0} />
        </div>
      )}
    </>
  );
}
