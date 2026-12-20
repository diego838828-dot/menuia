import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { MenuEditor, type EditorMenu } from "@/components/dashboard/menu-editor";

export const metadata = { title: "Editar cardápio" };

export default async function Page({ params }: { params: { id: string } }) {
  const s = await requireSession();
  const db = createClient();
  const { data: menu } = await db.from("menus").select("id, name, description, is_published, restaurants!inner(name, slug, owner_id)").eq("id", params.id).eq("restaurants.owner_id", s.userId).maybeSingle();
  if (!menu) notFound();
  const [{ data: categories }, { data: products }] = await Promise.all([
    db.from("categories").select("id, name").eq("menu_id", menu.id).order("position").order("created_at"),
    db.from("products").select("id, category_id, name, description, ingredients, price_cents, price_is_suggestion, image_url, is_available").eq("menu_id", menu.id).order("position").order("created_at"),
  ]);
  const r = menu.restaurants as unknown as { name: string; slug: string };
  const data: EditorMenu = {
    id: menu.id, name: menu.name, description: menu.description ?? "", isPublished: menu.is_published, restaurantName: r.name, slug: r.slug,
    categories: (categories ?? []).map((c) => ({
      id: c.id, name: c.name,
      products: (products ?? []).filter((p) => p.category_id === c.id).map((p) => ({
        id: p.id, name: p.name, description: p.description ?? "", ingredients: (p.ingredients ?? []).join(", "),
        priceCents: p.price_cents, priceIsSuggestion: p.price_is_suggestion, imageUrl: p.image_url, isAvailable: p.is_available,
      })),
    })),
  };
  return <MenuEditor menu={data} userId={s.userId} />;
}
