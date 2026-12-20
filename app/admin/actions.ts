"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { cancelPreapproval } from "@/services/mercadopago";
import { cleanText } from "@/lib/sanitize";
import type { ActionResult } from "@/app/dashboard/restaurantes/actions";

const uuid = z.string().uuid();

async function audit(adminId: string, action: string, target: string | null, details: Record<string, unknown> = {}) {
  await createServiceClient().from("admin_audit_log").insert({ admin_id: adminId, action, target_user_id: target, details });
}

export async function setUserBlocked(userId: string, blocked: boolean): Promise<ActionResult> {
  const admin = await requireSuperAdmin(); // permissão verificada no servidor, a cada chamada
  if (!uuid.safeParse(userId).success) return { ok: false, error: "Usuário inválido" };
  if (userId === admin.userId) return { ok: false, error: "Você não pode bloquear a própria conta." };

  const db = createServiceClient();
  const { data: target } = await db.from("profiles").select("role").eq("id", userId).maybeSingle();
  if (!target) return { ok: false, error: "Usuário não encontrado" };
  if (target.role === "super_admin") return { ok: false, error: "Não é possível bloquear outro super admin." };

  const { error } = await db.from("profiles").update({ is_blocked: blocked }).eq("id", userId);
  if (error) return { ok: false, error: "Não foi possível atualizar a conta." };
  await audit(admin.userId, blocked ? "user_blocked" : "user_unblocked", userId);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** Concessão ou remoção manual de plano (ex.: cortesia, suporte). Cancela cobrança recorrente anterior, se houver. */
export async function setUserPlan(userId: string, tier: "free" | "pro" | "premium"): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  if (!uuid.safeParse(userId).success || !["free", "pro", "premium"].includes(tier)) return { ok: false, error: "Dados inválidos" };

  const db = createServiceClient();
  const { data: live } = await db.from("subscriptions").select("id, tier, mp_preapproval_id").eq("user_id", userId).in("status", ["active", "pending", "past_due"]);
  for (const s of live ?? []) {
    if (s.mp_preapproval_id) {
      try { await cancelPreapproval(s.mp_preapproval_id); }
      catch { return { ok: false, error: "Não foi possível cancelar a cobrança recorrente no Mercado Pago. Nada foi alterado." }; }
    }
  }
  if (live?.length) await db.from("subscriptions").update({ status: "cancelled" }).in("id", live.map((s) => s.id));
  const { error } = await db.from("subscriptions").insert({ user_id: userId, tier, status: "active", current_period_end: null });
  if (error) return { ok: false, error: "Não foi possível atualizar a assinatura." };

  await audit(admin.userId, "plan_set_manual", userId, { from: live?.map((s) => s.tier), to: tier });
  revalidatePath("/admin", "layout");
  return { ok: true };
}

const planSchema = z.object({
  tier: z.enum(["free", "pro", "premium"]),
  name: z.string().trim().min(2).max(40),
  priceCents: z.number().int().min(0).max(1_000_000),
  maxMenus: z.number().int().min(1).max(1000),
  maxProducts: z.number().int().min(1).max(100000),
  aiPerMonth: z.number().int().min(0).max(100000),
  features: z.array(z.string().trim().min(1).max(80)).min(1).max(12),
});

export async function updatePlan(input: unknown): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const p = planSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Revise os valores do plano." };
  const v = p.data;
  if (v.tier === "free" && v.priceCents !== 0) return { ok: false, error: "O plano Gratuito deve custar R$ 0,00." };
  if (v.tier !== "free" && v.priceCents < 100) return { ok: false, error: "Planos pagos precisam custar pelo menos R$ 1,00." };

  const { error } = await createServiceClient().from("plans").update({
    name: cleanText(v.name), price_cents: v.priceCents, max_menus: v.maxMenus, max_products: v.maxProducts,
    ai_generations_per_month: v.aiPerMonth, features: v.features.map(cleanText), updated_at: new Date().toISOString(),
  }).eq("tier", v.tier);
  if (error) return { ok: false, error: "Não foi possível salvar o plano." };
  await audit(admin.userId, "plan_updated", null, { tier: v.tier, priceCents: v.priceCents });
  revalidatePath("/", "layout");
  return { ok: true };
}
