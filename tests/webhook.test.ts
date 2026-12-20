import crypto from "crypto";
import { beforeAll, describe, expect, it } from "vitest";

const SECRET = "segredo-de-teste";
let verify: typeof import("@/services/mercadopago").verifyWebhookSignature;

beforeAll(async () => {
  process.env.MERCADOPAGO_WEBHOOK_SECRET = SECRET;
  process.env.MERCADOPAGO_ACCESS_TOKEN = "x";
  verify = (await import("@/services/mercadopago")).verifyWebhookSignature;
});

function sign(dataId: string, requestId: string, ts: number, secret = SECRET) {
  const v1 = crypto.createHmac("sha256", secret).update(`id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`).digest("hex");
  return `ts=${ts},v1=${v1}`;
}

describe("verifyWebhookSignature", () => {
  it("aceita assinatura válida", () => {
    const ts = Date.now();
    expect(verify({ signatureHeader: sign("123", "req-1", ts), requestId: "req-1", dataId: "123" })).toBe(true);
  });
  it("rejeita segredo errado", () => {
    const ts = Date.now();
    expect(verify({ signatureHeader: sign("123", "req-1", ts, "outro"), requestId: "req-1", dataId: "123" })).toBe(false);
  });
  it("rejeita id adulterado", () => {
    const ts = Date.now();
    expect(verify({ signatureHeader: sign("123", "req-1", ts), requestId: "req-1", dataId: "999" })).toBe(false);
  });
  it("rejeita notificação antiga (replay)", () => {
    const ts = Date.now() - 30 * 60_000;
    expect(verify({ signatureHeader: sign("123", "req-1", ts), requestId: "req-1", dataId: "123" })).toBe(false);
  });
  it("rejeita cabeçalhos ausentes", () => {
    expect(verify({ signatureHeader: null, requestId: "r", dataId: "1" })).toBe(false);
    expect(verify({ signatureHeader: "ts=1,v1=abc", requestId: null, dataId: "1" })).toBe(false);
  });
});
