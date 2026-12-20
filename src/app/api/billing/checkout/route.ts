import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createSubscriptionCheckout } from "@/services/mercadopago";

export const runtime = "nodejs";
const bodySchema = z.object({ tier: z.enum(["pro", "premium"]) });

export async function POST(req: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !user.email) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = bodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Plano inválido" }, { status: 400 });

  // O preço vem SEMPRE do banco, nunca do cliente.
  const { data: plan } = await supabase.from("plans").select("name, price_cents").eq("tier", body.data.tier).single();
  if (!plan) return NextResponse.json({ error: "Plano não encontrado" }, { status: 404 });

  try {
    const url = await createSubscriptionCheckout({
      userId: user.id, email: user.email, tier: body.data.tier, name: plan.name, priceCents: plan.price_cents,
    });
    return NextResponse.json({ url });
  } catch {
    return NextResponse.json({ error: "Não foi possível iniciar o pagamento. Tente novamente." }, { status: 502 });
  }
}
