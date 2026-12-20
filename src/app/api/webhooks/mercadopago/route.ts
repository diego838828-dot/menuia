import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { cancelPreapproval, getPayment, getPreapproval, verifyWebhookSignature } from "@/services/mercadopago";

export const runtime = "nodejs";

type Tier = "pro" | "premium";
const PAID: Tier[] = ["pro", "premium"];

function parseRef(ref?: string | null): { userId: string; tier: Tier } | null {
  const [userId, tier] = (ref ?? "").split(":");
  if (!userId || !PAID.includes(tier as Tier)) return null;
  return { userId, tier: tier as Tier };
}

export async function POST(req: Request) {
  const url = new URL(req.url);
  const dataId = url.searchParams.get("data.id");

  const valid = verifyWebhookSignature({
    signatureHeader: req.headers.get("x-signature"),
    requestId: req.headers.get("x-request-id"),
    dataId,
  });
  if (!valid) return NextResponse.json({ error: "Assinatura inválida" }, { status: 401 });

  if (dataId && !/^[0-9A-Za-z-]{1,64}$/.test(dataId)) return NextResponse.json({ error: "Identificador inválido" }, { status: 400 });

  const event = await req.json().catch(() => null) as { type?: string } | null;
  const type = event?.type ?? url.searchParams.get("type");
  const admin = createServiceClient();

  try {
    // Estado real sempre consultado na API do Mercado Pago, nunca confiado no corpo da notificação.
    if (type === "subscription_preapproval" && dataId) {
      const pre = await getPreapproval(dataId);
      const ref = parseRef(pre.external_reference);
      if (!ref) return NextResponse.json({ ok: true });

      if (pre.status === "authorized") {
        const { data: plan } = await admin.from("plans").select("price_cents").eq("tier", ref.tier).single();
        const paidAmount = Math.round((pre.auto_recurring?.transaction_amount ?? 0) * 100);
        if (!plan || plan.price_cents !== paidAmount) {
          return NextResponse.json({ error: "Valor divergente do plano" }, { status: 422 });
        }
        // Encerra a assinatura vigente (gratuita ou paga anterior). Atenção: mp_preapproval_id é NULL na gratuita,
        // e em SQL "NULL <> x" não é verdadeiro, por isso o filtro .or() explícito.
        const { data: previous } = await admin.from("subscriptions").select("id, mp_preapproval_id")
          .eq("user_id", ref.userId).in("status", ["active", "pending", "past_due"])
          .or(`mp_preapproval_id.is.null,mp_preapproval_id.neq.${dataId}`);
        for (const old of previous ?? []) {
          // Plano pago anterior: cancela também a cobrança recorrente, para não cobrar em duplicidade.
          if (old.mp_preapproval_id) await cancelPreapproval(old.mp_preapproval_id).catch(() => undefined);
        }
        if (previous?.length) await admin.from("subscriptions").update({ status: "cancelled" }).in("id", previous.map((x) => x.id));
        await admin.from("subscriptions").upsert({
          user_id: ref.userId, tier: ref.tier, status: "active", mp_preapproval_id: dataId,
          current_period_end: pre.next_payment_date ?? null,
        }, { onConflict: "mp_preapproval_id" });
      } else if (pre.status === "cancelled" || pre.status === "paused") {
        await admin.from("subscriptions").update({ status: "cancelled" }).eq("mp_preapproval_id", dataId);
        const { data: rows } = await admin.from("subscriptions").select("id").eq("user_id", ref.userId).in("status", ["active"]);
        if (!rows?.length) await admin.from("subscriptions").insert({ user_id: ref.userId, tier: "free", status: "active" });
      }
    }

    if ((type === "payment" || type === "subscription_authorized_payment") && dataId) {
      const pay = await getPayment(dataId);
      const ref = parseRef(pay.external_reference);
      if (ref) {
        const statusMap: Record<string, string> = {
          approved: "approved", pending: "pending", in_process: "pending", rejected: "rejected",
          refunded: "refunded", cancelled: "cancelled", charged_back: "refunded",
        };
        const { data: sub } = await admin.from("subscriptions").select("id").eq("user_id", ref.userId)
          .eq("tier", ref.tier).order("created_at", { ascending: false }).limit(1).maybeSingle();
        await admin.from("payments").upsert({
          user_id: ref.userId, subscription_id: sub?.id ?? null, mp_payment_id: String(pay.id), tier: ref.tier,
          amount_cents: Math.round((pay.transaction_amount ?? 0) * 100),
          status: statusMap[pay.status ?? ""] ?? "pending", raw: pay as unknown as Record<string, unknown>,
        }, { onConflict: "mp_payment_id" });

        if (pay.status === "approved" && sub?.id) {
          const end = new Date(); end.setMonth(end.getMonth() + 1); end.setDate(end.getDate() + 3); // tolerância
          await admin.from("subscriptions").update({ status: "active", current_period_end: end.toISOString() }).eq("id", sub.id);
        }
      }
    }
  } catch {
    // 500 faz o Mercado Pago reenviar a notificação
    return NextResponse.json({ error: "Falha ao processar" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
