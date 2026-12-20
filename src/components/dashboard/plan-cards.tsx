"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { formatBRL } from "@/lib/money";
import { cancelSubscription } from "@/app/dashboard/assinatura/actions";

export type PlanView = { tier: "free" | "pro" | "premium"; name: string; priceCents: number; features: string[] };

export function PlanCards({ plans, current, canCancel }: { plans: PlanView[]; current: PlanView["tier"]; canCancel: boolean }) {
  const { notify } = useToast();
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [pending, start] = useTransition();

  async function subscribe(tier: "pro" | "premium") {
    setLoading(tier);
    try {
      const res = await fetch("/api/billing/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tier }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.url) { notify("error", json.error ?? "Não foi possível iniciar o pagamento."); return; }
      window.location.assign(json.url);
    } catch { notify("error", "Falha de conexão. Tente novamente."); }
    finally { setLoading(null); }
  }

  function cancel() {
    if (!window.confirm("Cancelar a assinatura? Seu plano volta para o Gratuito e você mantém os dados, mas não poderá criar novos itens acima do limite gratuito.")) return;
    start(async () => {
      const r = await cancelSubscription();
      if (!r.ok) return notify("error", r.error);
      notify("success", "Assinatura cancelada.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((p) => {
          const isCurrent = p.tier === current;
          const highlight = p.tier === "pro";
          return (
            <div key={p.tier} className={`flex flex-col rounded-xl border p-6 ${highlight ? "border-lime-500 ring-1 ring-lime-500" : "border-ink-100"}`}>
              <div className="flex items-center justify-between"><h3 className="text-lg font-bold">{p.name}</h3>{isCurrent && <span className="rounded-full bg-lime-100 px-2 py-0.5 text-xs font-medium text-lime-800">Plano atual</span>}</div>
              <p className="mt-3"><span className="text-3xl font-bold">{p.priceCents === 0 ? "Grátis" : formatBRL(p.priceCents)}</span>{p.priceCents > 0 && <span className="text-sm text-ink-600"> /mês</span>}</p>
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-lime-600" />{f}</li>)}
              </ul>
              {p.tier !== "free" && (
                <Button className="mt-6" variant={highlight ? "primary" : "dark"} disabled={isCurrent || !!loading} loading={loading === p.tier} onClick={() => subscribe(p.tier as "pro" | "premium")}>
                  {isCurrent ? "Plano atual" : current === "free" ? `Assinar ${p.name}` : `Mudar para ${p.name}`}
                </Button>
              )}
            </div>
          );
        })}
      </div>
      {canCancel && <Button variant="outline" size="sm" loading={pending} onClick={cancel}>Cancelar assinatura</Button>}
    </div>
  );
}
