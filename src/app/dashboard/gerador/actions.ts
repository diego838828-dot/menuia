"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { aiOutputSchema } from "@/lib/validation/schemas";
import { cleanText } from "@/lib/sanitize";
import type { ActionResult } from "@/app/dashboard/restaurantes/actions";

const saveSchema = z.object({
  restaurantId: z.string().uuid(),
  menuName: z.string().trim().min(1).max(120),
  output: aiOutputSchema,
});

/** Salva o resultado (já revisado pelo usuário) como cardápio em rascunho. Revalida tudo no servidor. */
export async function saveGeneratedMenu(input: unknown): Promise<ActionResult<{ id: string }>> {
  const s = await requireSession();
  if (s.isBlocked) return { ok: false, error: "Conta bloqueada" };
  const p = saveSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Há campos inválidos no cardápio. Revise nomes, descrições e preços." };

  const db = createClient();
  const { restaurantId, menuName, output } = p.data;

  const { data: menu, error: menuErr } = await db.from("menus").insert({
    restaurant_id: restaurantId, name: cleanText(menuName), description: cleanText(output.tagline).slice(0, 400) || null,
  }).select("id").single();
  if (menuErr || !menu) {
    const msg = menuErr?.message.includes("Limite de cardápios")
      ? "Você atingiu o limite de cardápios do seu plano. Faça upgrade para criar mais."
      : "Não foi possível salvar o cardápio. Tente novamente.";
    return { ok: false, error: msg };
  }

  const rollback = async (error: string): Promise<ActionResult<never>> => {
    await db.from("menus").delete().eq("id", menu.id); // cascata remove categorias/produtos
    return { ok: false, error };
  };

  const { data: cats, error: catErr } = await db.from("categories").insert(
    output.categories.map((c, i) => ({ menu_id: menu.id, name: cleanText(c.name), position: i }))
  ).select("id, position");
  if (catErr || !cats) return rollback("Não foi possível salvar as categorias.");

  const byPos = new Map(cats.map((c) => [c.position, c.id]));
  const rows = output.categories.flatMap((c, ci) => c.products.map((pr, pi) => ({
    menu_id: menu.id, category_id: byPos.get(ci)!, name: cleanText(pr.name), description: cleanText(pr.description) || null,
    price_cents: pr.priceCents, price_is_suggestion: pr.priceCents != null && pr.priceIsSuggestion, position: pi,
  })));

  const { error: prodErr } = await db.from("products").insert(rows);
  if (prodErr) {
    return rollback(prodErr.message.includes("Limite de produtos")
      ? "O cardápio tem mais produtos do que o seu plano permite. Remova alguns ou faça upgrade."
      : "Não foi possível salvar os produtos.");
  }

  revalidatePath("/dashboard", "layout");
  return { ok: true, data: { id: menu.id } };
}
