import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { PlanForm, type AdminPlan } from "@/components/admin/plan-form";

export const metadata = { title: "Planos" };

export default async function Page() {
  const { data } = await createClient().from("plans").select("*").order("price_cents");
  const plans: AdminPlan[] = (data ?? []).map((p) => ({ tier: p.tier, name: p.name, priceCents: p.price_cents, maxMenus: p.max_menus, maxProducts: p.max_products, aiPerMonth: p.ai_generations_per_month, features: Array.isArray(p.features) ? (p.features as string[]) : [] }));
  return (
    <>
      <PageHeader title="Planos" description="Os limites valem na hora, inclusive para quem já assina. Mudar o preço afeta apenas novas assinaturas: quem já assina continua pagando o valor com que contratou." />
      <div className="grid gap-5 lg:grid-cols-3">{plans.map((p) => <PlanForm key={p.tier} plan={p} />)}</div>
    </>
  );
}
