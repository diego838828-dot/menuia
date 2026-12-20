"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { categorySchema, menuSchema, productSchema } from "@/lib/validation/schemas";
import { cleanText } from "@/lib/sanitize";
import { isOwnImageUrl } from "@/lib/storage";
import type { ActionResult } from "@/app/dashboard/restaurantes/actions";

const uuid = z.string().uuid();
const fail = (error: string): ActionResult<never> => ({ ok: false, error });

function mapDbError(message?: string, code?: string) {
  if (message?.includes("Limite de cardápios")) return "Você atingiu o limite de cardápios do seu plano. Faça upgrade para criar mais.";
  if (message?.includes("Limite de produtos")) return "Você atingiu o limite de produtos do seu plano. Faça upgrade para cadastrar mais.";
  if (code === "42501") return "Você não tem permissão para esta ação.";
  return "Não foi possível salvar. Tente novamente.";
}

async function ctx() {
  const s = await requireSession();
  if (s.isBlocked) throw new Error("blocked");
  return { s, db: createClient() };
}
const refresh = () => revalidatePath("/dashboard", "layout");

// ---------- Cardápios ----------
export async function createMenu(input: unknown): Promise<ActionResult<{ id: string }>> {
  const p = menuSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Revise os campos.", fieldErrors: p.error.flatten().fieldErrors };
  const { db } = await ctx();
  const { data, error } = await db.from("menus").insert({
    restaurant_id: p.data.restaurantId, name: cleanText(p.data.name), description: cleanText(p.data.description ?? "") || null,
  }).select("id").single();
  if (error) return fail(mapDbError(error.message, error.code));
  refresh();
  return { ok: true, data: { id: data.id } };
}

export async function updateMenu(id: string, input: { name: string; description: string }): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return fail("Cardápio inválido");
  const name = cleanText(input.name).slice(0, 120);
  if (!name) return fail("Informe o nome do cardápio");
  const { db } = await ctx();
  const { error } = await db.from("menus").update({ name, description: cleanText(input.description).slice(0, 400) || null }).eq("id", id);
  if (error) return fail(mapDbError(error.message, error.code));
  refresh();
  return { ok: true };
}

export async function deleteMenu(id: string): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return fail("Cardápio inválido");
  const { db } = await ctx();
  const { error } = await db.from("menus").delete().eq("id", id);
  if (error) return fail(mapDbError(error.message, error.code));
  refresh();
  return { ok: true };
}

export async function setMenuPublished(id: string, published: boolean): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return fail("Cardápio inválido");
  const { db } = await ctx();
  if (published) {
    const { count } = await db.from("products").select("id", { count: "exact", head: true }).eq("menu_id", id);
    if (!count) return fail("Cadastre ao menos um produto antes de publicar.");
    const { count: suggested } = await db.from("products").select("id", { count: "exact", head: true }).eq("menu_id", id).eq("price_is_suggestion", true);
    if (suggested) return fail(`${suggested} ${suggested === 1 ? "produto tem preço sugerido" : "produtos têm preços sugeridos"} pela IA. Edite cada um, confirme o valor e salve antes de publicar.`);
  }
  const { error } = await db.from("menus").update({ is_published: published }).eq("id", id);
  if (error) return fail(mapDbError(error.message, error.code));
  refresh();
  return { ok: true };
}

// ---------- Categorias ----------
export async function createCategory(input: unknown): Promise<ActionResult> {
  const p = categorySchema.safeParse(input);
  if (!p.success) return fail("Informe o nome da categoria");
  const { db } = await ctx();
  const { data: last } = await db.from("categories").select("position").eq("menu_id", p.data.menuId).order("position", { ascending: false }).limit(1).maybeSingle();
  const { error } = await db.from("categories").insert({
    menu_id: p.data.menuId, name: cleanText(p.data.name), description: cleanText(p.data.description ?? "") || null, position: (last?.position ?? -1) + 1,
  });
  if (error) return fail(mapDbError(error.message, error.code));
  refresh();
  return { ok: true };
}

export async function renameCategory(id: string, name: string): Promise<ActionResult> {
  const n = cleanText(name).slice(0, 80);
  if (!uuid.safeParse(id).success || !n) return fail("Nome inválido");
  const { db } = await ctx();
  const { error } = await db.from("categories").update({ name: n }).eq("id", id);
  if (error) return fail(mapDbError(error.message, error.code));
  refresh();
  return { ok: true };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return fail("Categoria inválida");
  const { db } = await ctx();
  const { error } = await db.from("categories").delete().eq("id", id);
  if (error) return fail(mapDbError(error.message, error.code));
  refresh();
  return { ok: true };
}

/** Troca a posição com o vizinho anterior/seguinte, dentro do mesmo cardápio. */
export async function moveCategory(id: string, dir: "up" | "down"): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return fail("Categoria inválida");
  const { db } = await ctx();
  const { data: cur } = await db.from("categories").select("id, menu_id").eq("id", id).single();
  if (!cur) return fail("Categoria não encontrada");
  const { data: list } = await db.from("categories").select("id").eq("menu_id", cur.menu_id).order("position").order("created_at");
  if (!list) return fail("Não foi possível reordenar");
  const ids = list.map((c) => c.id);
  const i = ids.indexOf(id); const j = dir === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= ids.length) return { ok: true };
  [ids[i], ids[j]] = [ids[j], ids[i]];
  const results = await Promise.all(ids.map((cid, pos) => db.from("categories").update({ position: pos }).eq("id", cid)));
  if (results.some((r) => r.error)) return fail("Não foi possível reordenar");
  refresh();
  return { ok: true };
}

// ---------- Produtos ----------
const productInput = productSchema.extend({ imageUrl: z.string().url().nullable(), ingredients: z.string().max(400).optional() });

export async function saveProduct(id: string | null, input: unknown): Promise<ActionResult> {
  const p = productInput.safeParse(input);
  if (!p.success) return { ok: false, error: "Revise os campos.", fieldErrors: p.error.flatten().fieldErrors };
  const { s, db } = await ctx();
  if (!isOwnImageUrl(p.data.imageUrl, s.userId)) return fail("Imagem inválida");
  const row = {
    menu_id: p.data.menuId, category_id: p.data.categoryId, name: cleanText(p.data.name),
    description: cleanText(p.data.description ?? "") || null,
    ingredients: cleanText(p.data.ingredients ?? "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 30),
    price_cents: p.data.priceCents, price_is_suggestion: false, image_url: p.data.imageUrl, is_available: p.data.isAvailable,
  };
  if (id) {
    if (!uuid.safeParse(id).success) return fail("Produto inválido");
    const { error } = await db.from("products").update(row).eq("id", id);
    if (error) return fail(mapDbError(error.message, error.code));
  } else {
    const { data: last } = await db.from("products").select("position").eq("category_id", row.category_id).order("position", { ascending: false }).limit(1).maybeSingle();
    const { error } = await db.from("products").insert({ ...row, position: (last?.position ?? -1) + 1 });
    if (error) return fail(mapDbError(error.message, error.code));
  }
  refresh();
  return { ok: true };
}

export async function setProductAvailable(id: string, available: boolean): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return fail("Produto inválido");
  const { db } = await ctx();
  const { error } = await db.from("products").update({ is_available: available }).eq("id", id);
  if (error) return fail(mapDbError(error.message, error.code));
  refresh();
  return { ok: true };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return fail("Produto inválido");
  const { db } = await ctx();
  const { error } = await db.from("products").delete().eq("id", id);
  if (error) return fail(mapDbError(error.message, error.code));
  refresh();
  return { ok: true };
}

export async function moveProduct(id: string, dir: "up" | "down"): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return fail("Produto inválido");
  const { db } = await ctx();
  const { data: cur } = await db.from("products").select("id, category_id").eq("id", id).single();
  if (!cur) return fail("Produto não encontrado");
  const { data: list } = await db.from("products").select("id").eq("category_id", cur.category_id).order("position").order("created_at");
  if (!list) return fail("Não foi possível reordenar");
  const ids = list.map((x) => x.id);
  const i = ids.indexOf(id); const j = dir === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= ids.length) return { ok: true };
  [ids[i], ids[j]] = [ids[j], ids[i]];
  const results = await Promise.all(ids.map((pid, pos) => db.from("products").update({ position: pos }).eq("id", pid)));
  if (results.some((r) => r.error)) return fail("Não foi possível reordenar");
  refresh();
  return { ok: true };
}
