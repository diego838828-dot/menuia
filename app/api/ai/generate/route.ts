import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { aiInputSchema } from "@/lib/validation/schemas";
import { generateMenu } from "@/services/ai";

export const runtime = "nodejs";
const MAX_PER_MINUTE = 3;

export async function POST(req: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("is_blocked").eq("id", user.id).single();
  if (profile?.is_blocked) return NextResponse.json({ error: "Conta bloqueada" }, { status: 403 });

  const body = aiInputSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: "Dados inválidos", details: body.error.flatten() }, { status: 400 });
  }

  // Rate limit por minuto (persistido no banco, funciona em ambiente serverless)
  const minuteAgo = new Date(Date.now() - 60_000).toISOString();
  const { count: recent } = await supabase.from("ai_generations")
    .select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", minuteAgo);
  if ((recent ?? 0) >= MAX_PER_MINUTE) {
    return NextResponse.json({ error: "Muitas solicitações. Aguarde um minuto." }, { status: 429 });
  }

  // Limite mensal conforme o plano contratado
  const { data: tier } = await supabase.rpc("user_tier", { uid: user.id });
  const { data: plan } = await supabase.from("plans").select("ai_generations_per_month").eq("tier", tier ?? "free").single();
  const monthStart = new Date(); monthStart.setUTCDate(1); monthStart.setUTCHours(0, 0, 0, 0);
  const { count: monthly } = await supabase.from("ai_generations")
    .select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "success")
    .gte("created_at", monthStart.toISOString());
  if (plan && (monthly ?? 0) >= plan.ai_generations_per_month) {
    return NextResponse.json({ error: "Limite mensal de gerações do seu plano atingido. Faça upgrade para continuar." }, { status: 402 });
  }

  try {
    const output = await generateMenu(body.data);
    await supabase.from("ai_generations").insert({
      user_id: user.id, restaurant_id: body.data.restaurantId ?? null, input: body.data, output, status: "success",
    });
    return NextResponse.json({ data: output });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erro desconhecido";
    await supabase.from("ai_generations").insert({
      user_id: user.id, restaurant_id: body.data.restaurantId ?? null, input: body.data, status: "error", error_message: message.slice(0, 300),
    });
    return NextResponse.json({ error: "Não foi possível gerar o cardápio agora. Tente novamente." }, { status: 502 });
  }
}
