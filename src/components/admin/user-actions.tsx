"use client";
import { useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { setUserBlocked, setUserPlan } from "@/app/admin/actions";

export function BlockButton({ userId, blocked, disabled }: { userId: string; blocked: boolean; disabled?: boolean }) {
  const [pending, start] = useTransition();
  const { notify } = useToast(); const router = useRouter();
  return (
    <Button size="sm" variant={blocked ? "outline" : "danger"} disabled={disabled} loading={pending} onClick={() => {
      if (!blocked && !window.confirm("Bloquear esta conta? O usuário perde o acesso ao painel e os cardápios dele saem do ar.")) return;
      start(async () => {
        const r = await setUserBlocked(userId, !blocked);
        if (!r.ok) return notify("error", r.error);
        notify("success", blocked ? "Conta desbloqueada." : "Conta bloqueada.");
        router.refresh();
      });
    }}>{blocked ? "Desbloquear" : "Bloquear"}</Button>
  );
}

export function PlanSelect({ userId, current }: { userId: string; current: "free" | "pro" | "premium" }) {
  const [pending, start] = useTransition();
  const [value, setValue] = useState(current);
  const { notify } = useToast(); const router = useRouter();
  return (
    <select aria-label="Plano do usuário" value={value} disabled={pending} className="h-8 rounded-lg border border-ink-200 bg-white px-2 text-sm"
      onChange={(e) => {
        const tier = e.target.value as typeof current;
        if (!window.confirm(`Definir manualmente o plano ${tier}? Qualquer cobrança recorrente atual será cancelada.`)) return;
        setValue(tier);
        start(async () => {
          const r = await setUserPlan(userId, tier);
          if (!r.ok) { setValue(current); return notify("error", r.error); }
          notify("success", "Plano atualizado.");
          router.refresh();
        });
      }}>
      <option value="free">Gratuito</option><option value="pro">Pro</option><option value="premium">Premium</option>
    </select>
  );
}
