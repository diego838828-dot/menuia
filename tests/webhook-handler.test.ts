import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, any>;
const db: Record<string, Row[]> = { plans: [], subscriptions: [], payments: [] };
let seq = 0;

// Banco em memória com semântica SQL de NULL e o índice "uma assinatura viva por usuário".
function assertLiveUnique() {
  const live = db.subscriptions.filter((s) => ["active", "pending", "past_due"].includes(s.status));
  const users = live.map((s) => s.user_id);
  if (new Set(users).size !== users.length) throw new Error("violates unique index subscriptions_one_live_per_user");
}

class Q {
  op: "select" | "update" | "insert" | "upsert" = "select";
  payload: any; opts: any; preds: ((r: Row) => boolean)[] = [];
  constructor(public t: string) {}
  select() { return this; } order() { return this; } limit() { return this; }
  eq(c: string, v: any) { this.preds.push((r) => r[c] === v); return this; }
  neq(c: string, v: any) { this.preds.push((r) => r[c] != null && r[c] !== v); return this; } // NULL <> x => falso
  in(c: string, a: any[]) { this.preds.push((r) => a.includes(r[c])); return this; }
  or(expr: string) {
    const parts = expr.split(",").map((p) => p.split("."));
    this.preds.push((r) => parts.some(([c, o, ...v]) => (o === "is" ? r[c] == null : r[c] != null && r[c] !== v.join("."))));
    return this;
  }
  update(p: Row) { this.op = "update"; this.payload = p; return this; }
  insert(p: Row) { this.op = "insert"; this.payload = p; return this; }
  upsert(p: Row, o: any) { this.op = "upsert"; this.payload = p; this.opts = o; return this; }
  rows() { return db[this.t].filter((r) => this.preds.every((f) => f(r))); }
  run() {
    if (this.op === "select") return this.rows();
    if (this.op === "update") { const rs = this.rows(); const snap = rs.map((r) => ({ ...r })); rs.forEach((r) => Object.assign(r, this.payload)); try { assertLiveUnique(); } catch (e) { rs.forEach((r, i) => Object.assign(r, snap[i])); throw e; } return rs; }
    const insert = () => { const row = { id: `id${++seq}`, ...this.payload }; db[this.t].push(row); try { assertLiveUnique(); } catch (e) { db[this.t].pop(); throw e; } return [row]; };
    if (this.op === "insert") return insert();
    const col = this.opts.onConflict; const ex = db[this.t].find((r) => r[col] === this.payload[col]);
    if (ex) { Object.assign(ex, this.payload); assertLiveUnique(); return [ex]; }
    return insert();
  }
  async single() { return { data: this.run()[0] ?? null, error: null }; }
  async maybeSingle() { return this.single(); }
  then(res: any, rej: any) { try { return Promise.resolve({ data: this.run(), error: null }).then(res, rej); } catch (e) { return Promise.reject(e).then(res, rej); } }
}

let preapproval: any; const cancelled: string[] = []; let sigOk = true;
vi.mock("@/lib/supabase/server", () => ({ createServiceClient: () => ({ from: (t: string) => new Q(t) }) }));
vi.mock("@/services/mercadopago", () => ({
  verifyWebhookSignature: () => sigOk,
  getPreapproval: async () => preapproval,
  getPayment: async () => ({}),
  cancelPreapproval: async (id: string) => { cancelled.push(id); },
}));

const call = async (id: string) => {
  const { POST } = await import("@/app/api/webhooks/mercadopago/route");
  const res = await POST(new Request(`http://x/api/webhooks/mercadopago?data.id=${id}&type=subscription_preapproval`, { method: "POST", body: JSON.stringify({ type: "subscription_preapproval" }) }));
  return res.status;
};
const live = (u: string) => db.subscriptions.filter((s) => s.user_id === u && s.status === "active");

beforeEach(() => {
  db.plans = [{ tier: "pro", price_cents: 4900 }, { tier: "premium", price_cents: 9900 }];
  db.subscriptions = [{ id: "free1", user_id: "u1", tier: "free", status: "active", mp_preapproval_id: null }];
  db.payments = []; cancelled.length = 0; sigOk = true;
});

describe("webhook de assinatura (Mercado Pago)", () => {
  it("assinatura autorizada substitui a gratuita sem violar o índice", async () => {
    preapproval = { external_reference: "u1:pro", status: "authorized", auto_recurring: { transaction_amount: 49 }, next_payment_date: "2027-01-19T00:00:00Z" };
    expect(await call("PRE1")).toBe(200);
    expect(live("u1")).toHaveLength(1);
    expect(live("u1")[0]).toMatchObject({ tier: "pro", mp_preapproval_id: "PRE1" });
    expect(db.subscriptions.find((s) => s.id === "free1")!.status).toBe("cancelled");
    expect(cancelled).toEqual([]);
  });

  it("troca de plano pago cancela a cobrança antiga no Mercado Pago", async () => {
    db.subscriptions = [{ id: "s1", user_id: "u1", tier: "pro", status: "active", mp_preapproval_id: "OLD" }];
    preapproval = { external_reference: "u1:premium", status: "authorized", auto_recurring: { transaction_amount: 99 } };
    expect(await call("NEW")).toBe(200);
    expect(cancelled).toEqual(["OLD"]);
    expect(live("u1")).toHaveLength(1);
    expect(live("u1")[0]).toMatchObject({ tier: "premium", mp_preapproval_id: "NEW" });
  });

  it("valor diferente do preço do plano não libera nada", async () => {
    preapproval = { external_reference: "u1:premium", status: "authorized", auto_recurring: { transaction_amount: 1 } };
    expect(await call("PRE2")).toBe(422);
    expect(live("u1")[0].tier).toBe("free");
  });

  it("assinatura inválida é recusada e não altera dados", async () => {
    sigOk = false;
    preapproval = { external_reference: "u1:pro", status: "authorized", auto_recurring: { transaction_amount: 49 } };
    expect(await call("PRE3")).toBe(401);
    expect(live("u1")[0].tier).toBe("free");
  });

  it("assinatura cancelada volta o usuário para o plano gratuito", async () => {
    db.subscriptions = [{ id: "s1", user_id: "u1", tier: "pro", status: "active", mp_preapproval_id: "PRE4" }];
    preapproval = { external_reference: "u1:pro", status: "cancelled", auto_recurring: { transaction_amount: 49 } };
    expect(await call("PRE4")).toBe(200);
    expect(live("u1")).toHaveLength(1);
    expect(live("u1")[0].tier).toBe("free");
  });

  it("rejeita identificador com caracteres inesperados", async () => {
    preapproval = {};
    expect(await call("a,b.eq.x")).toBe(400);
  });
});
