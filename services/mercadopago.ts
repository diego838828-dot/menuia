import crypto from "crypto";
import { MercadoPagoConfig, PreApproval, Payment } from "mercadopago";
import { serverEnv, publicEnv } from "@/lib/env";

function mp() {
  return new MercadoPagoConfig({ accessToken: serverEnv("MERCADOPAGO_ACCESS_TOKEN") });
}

export async function createSubscriptionCheckout(opts: {
  userId: string; email: string; tier: "pro" | "premium"; name: string; priceCents: number;
}) {
  const res = await new PreApproval(mp()).create({
    body: {
      reason: `MenuIA ${opts.name}`,
      external_reference: `${opts.userId}:${opts.tier}`,
      payer_email: opts.email,
      back_url: `${publicEnv.appUrl}/dashboard/assinatura?retorno=1`,
      status: "pending",
      auto_recurring: {
        frequency: 1,
        frequency_type: "months",
        transaction_amount: opts.priceCents / 100,
        currency_id: "BRL",
      },
    },
  });
  if (!res.init_point) throw new Error("Mercado Pago não retornou o link de pagamento");
  return res.init_point;
}

/** Cancela a cobrança recorrente no Mercado Pago. */
export const cancelPreapproval = (id: string) => new PreApproval(mp()).update({ id, body: { status: "cancelled" } });

export const getPreapproval = (id: string) => new PreApproval(mp()).get({ id });
export const getPayment = (id: string) => new Payment(mp()).get({ id });

/**
 * Valida a assinatura do webhook conforme documentação do Mercado Pago.
 * manifest = "id:<data.id>;request-id:<x-request-id>;ts:<ts>;"  → HMAC-SHA256 com o segredo.
 */
export function verifyWebhookSignature(opts: {
  signatureHeader: string | null; requestId: string | null; dataId: string | null;
}): boolean {
  const { signatureHeader, requestId, dataId } = opts;
  if (!signatureHeader || !requestId || !dataId) return false;

  const parts = Object.fromEntries(
    signatureHeader.split(",").map((p) => p.trim().split("=", 2) as [string, string])
  );
  const ts = parts["ts"]; const v1 = parts["v1"];
  if (!ts || !v1) return false;

  // rejeita notificações com mais de 10 minutos (anti-replay)
  const ageMs = Date.now() - Number(ts);
  if (!Number.isFinite(ageMs) || Math.abs(ageMs) > 10 * 60_000) return false;

  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`;
  const expected = crypto.createHmac("sha256", serverEnv("MERCADOPAGO_WEBHOOK_SECRET")).update(manifest).digest("hex");

  const a = Buffer.from(expected); const b = Buffer.from(v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
