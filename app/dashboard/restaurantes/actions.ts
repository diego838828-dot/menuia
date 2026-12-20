"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { restaurantSchema } from "@/lib/validation/schemas";
import { cleanText } from "@/lib/sanitize";
import { isOwnImageUrl } from "@/lib/storage";

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };

const withImages = restaurantSchema.extend({ logoUrl: z.string().url().nullable(), coverUrl: z.string().url().nullable() });

async function prepare(input: unknown) {
  const session = await requireSession();
  if (session.isBlocked) return { error: "Conta bloqueada" as const };
  const parsed = withImages.safeParse(input);
  if (!parsed.success) return { parseError: parsed.error.flatten().fieldErrors };
  const v = parsed.data;
  if (!isOwnImageUrl(v.logoUrl, session.userId) || !isOwnImageUrl(v.coverUrl, session.userId)) return { error: "Imagem inválida" as const };
  return {
    session,
    row: {
      name: cleanText(v.name), slug: v.slug,
      establishment_type: cleanText(v.establishmentType ?? "") || null,
      cuisine_type: cleanText(v.cuisineType ?? "") || null,
      description: cleanText(v.description ?? "") || null,
      whatsapp: v.whatsapp || null, primary_color: v.primaryColor,
      logo_url: v.logoUrl, cover_url: v.coverUrl,
    },
  };
}

function dbError(code?: string): string {
  if (code === "23505") return "Este endereço já está em uso. Escolha outro.";
  return "Não foi possível salvar. Tente novamente.";
}

export async function createRestaurant(input: unknown): Promise<ActionResult<{ id: string }>> {
  const p = await prepare(input);
  if ("error" in p && p.error) return { ok: false, error: p.error };
  if ("parseError" in p) return { ok: false, error: "Revise os campos destacados.", fieldErrors: p.parseError };
  const { data, error } = await createClient().from("restaurants").insert({ ...p.row!, owner_id: p.session!.userId }).select("id").single();
  if (error) return { ok: false, error: dbError(error.code) };
  revalidatePath("/dashboard", "layout");
  return { ok: true, data: { id: data.id } };
}

export async function updateRestaurant(id: string, input: unknown): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: "Restaurante inválido" };
  const p = await prepare(input);
  if ("error" in p && p.error) return { ok: false, error: p.error };
  if ("parseError" in p) return { ok: false, error: "Revise os campos destacados.", fieldErrors: p.parseError };
  const { error, count } = await createClient().from("restaurants").update(p.row!, { count: "exact" }).eq("id", id).eq("owner_id", p.session!.userId);
  if (error) return { ok: false, error: dbError(error.code) };
  if (!count) return { ok: false, error: "Restaurante não encontrado" };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function deleteRestaurant(id: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: "Restaurante inválido" };
  const session = await requireSession();
  const { error } = await createClient().from("restaurants").delete().eq("id", id).eq("owner_id", session.userId);
  if (error) return { ok: false, error: "Não foi possível excluir. Tente novamente." };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
