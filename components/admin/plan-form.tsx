"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { parsePriceToCents } from "@/lib/money";
import { updatePlan } from "@/app/admin/actions";

export type AdminPlan = { tier: "free" | "pro" | "premium"; name: string; priceCents: number; maxMenus: number; maxProducts: number; aiPerMonth: number; features: string[] };

export function PlanForm({ plan }: { plan: AdminPlan }) {
  const router = useRouter(); const { notify } = useToast();
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: plan.name, price: (plan.priceCents / 100).toFixed(2).replace(".", ","), maxMenus: String(plan.maxMenus), maxProducts: String(plan.maxProducts), ai: String(plan.aiPerMonth), features: plan.features.join("\n") });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const cents = parsePriceToCents(f.price);
    if (cents === null || cents === "invalid") return notify("error", "Informe um preço válido.");
    setBusy(true);
    const r = await updatePlan({ tier: plan.tier, name: f.name, priceCents: cents, maxMenus: Number(f.maxMenus), maxProducts: Number(f.maxProducts), aiPerMonth: Number(f.ai), features: f.features.split("\n").map((x) => x.trim()).filter(Boolean) });
    setBusy(false);
    if (!r.ok) return notify("error", r.error);
    notify("success", `Plano ${f.name} salvo.`);
    router.refresh();
  }

  return (
    <Card className="p-5">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <h2 className="font-semibold capitalize">{plan.tier}</h2>
        <Field label="Nome"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Preço mensal (R$)"><Input inputMode="decimal" value={f.price} disabled={plan.tier === "free"} onChange={(e) => setF({ ...f, price: e.target.value })} /></Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Cardápios"><Input inputMode="numeric" value={f.maxMenus} onChange={(e) => setF({ ...f, maxMenus: e.target.value })} /></Field>
          <Field label="Produtos"><Input inputMode="numeric" value={f.maxProducts} onChange={(e) => setF({ ...f, maxProducts: e.target.value })} /></Field>
          <Field label="IA por mês"><Input inputMode="numeric" value={f.ai} onChange={(e) => setF({ ...f, ai: e.target.value })} /></Field>
        </div>
        <Field label="Recursos exibidos" hint="Um por linha"><Textarea value={f.features} onChange={(e) => setF({ ...f, features: e.target.value })} /></Field>
        <Button type="submit" loading={busy}>Salvar plano</Button>
      </form>
    </Card>
  );
}
