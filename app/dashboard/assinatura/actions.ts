"use server";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { cancelPreapproval } from "@/services/mercadopago";
import type { ActionResult } from "@/app/dashboard/restaurantes/actions";

/** Cancela a assinatura paga do usuário logado: primeiro no Mercado Pago, depois no banco. */
export async function cancelSubscription(): Promise<ActionResult> {
  const s = await requireSession();
  const { data: sub } = await createClient().from("subscriptions").select("id, mp_preapproval_id")
    .eq("user_id", s.userId).eq("status", "active").not("mp_preapproval_id", "is", null).maybeSingle();
  if (!sub?.mp_preapproval_id) return { ok: false, error: "Você não possui assinatura paga ativa." };

  try { await cancelPreapproval(sub.mp_preapproval_id); }
  catch { return { ok: false, error: "Não foi possível cancelar no Mercado Pago agora. Tente novamente em instantes." }; }

  const admin = createServiceClient();
  await admin.from("subscriptions").update({ status: "cancelled" }).eq("id", sub.id);
  const { data: live } = await admin.from("subscriptions").select("id").eq("user_id", s.userId).in("status", ["active", "pending", "past_due"]).limit(1);
  if (!live?.length) await admin.from("subscriptions").insert({ user_id: s.userId, tier: "free", status: "active" });

  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
