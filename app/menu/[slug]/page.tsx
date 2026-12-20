import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatBRL } from "@/lib/money";
import { readableOn } from "@/lib/color";
import { MessageCircle } from "lucide-react";

export const dynamic = "force-dynamic";
type Props = { params: { slug: string }; searchParams: { m?: string } };

async function load(slug: string, menuId?: string) {
  const db = createClient();
  const { data: restaurant } = await db.from("restaurants")
    .select("id, name, description, logo_url, cover_url, whatsapp, primary_color, cuisine_type").eq("slug", slug).maybeSingle();
  if (!restaurant) return null;
  const { data: menus } = await db.from("menus").select("id, name, description")
    .eq("restaurant_id", restaurant.id).eq("is_published", true).order("position").order("created_at");
  if (!menus?.length) return null;
  const menu = menus.find((m) => m.id === menuId) ?? menus[0];
  const [{ data: categories }, { data: products }] = await Promise.all([
    db.from("categories").select("id, name, description").eq("menu_id", menu.id).order("position").order("created_at"),
    db.from("products").select("id, category_id, name, description, price_cents, image_url, is_available").eq("menu_id", menu.id).order("position").order("created_at"),
  ]);
  return { restaurant, menus, menu, categories: categories ?? [], products: products ?? [] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load(params.slug);
  if (!d) return { title: "Cardápio não encontrado" };
  return {
    title: `${d.restaurant.name} | Cardápio`,
    description: d.restaurant.description ?? `Veja o cardápio de ${d.restaurant.name}.`,
    openGraph: { title: d.restaurant.name, images: d.restaurant.cover_url ? [d.restaurant.cover_url] : undefined },
  };
}

export default async function PublicMenu({ params, searchParams }: Props) {
  const d = await load(params.slug, searchParams.m);
  if (!d) notFound();
  const { restaurant: r, menus, menu, categories, products } = d;
  const accent = r.primary_color as string;
  const onAccent = readableOn(accent);
  const wa = r.whatsapp ? `https://wa.me/${r.whatsapp}?text=${encodeURIComponent(`Olá, ${r.name}! Vi o cardápio e gostaria de fazer um pedido.`)}` : null;

  return (
    <div className="min-h-screen bg-ink-50 pb-28">
      <div className="mx-auto max-w-2xl bg-white min-h-screen shadow-sm">
        <div className="relative h-40 sm:h-52 bg-ink-100" style={{ backgroundColor: r.cover_url ? undefined : accent }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {r.cover_url && <img src={r.cover_url} alt="" className="h-full w-full object-cover" />}
        </div>

        <header className="relative px-5 pb-4">
          <div className="-mt-10 h-20 w-20 overflow-hidden rounded-2xl border-4 border-white bg-white shadow">
            {r.logo_url
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={r.logo_url} alt={`Logo de ${r.name}`} className="h-full w-full object-cover" />
              : <div className="grid h-full w-full place-items-center text-2xl font-bold" style={{ backgroundColor: accent, color: onAccent }}>{r.name.charAt(0)}</div>}
          </div>
          <h1 className="mt-3 text-2xl font-bold">{r.name}</h1>
          {r.description && <p className="mt-1 text-sm text-ink-600">{r.description}</p>}
          {menu.description && <p className="mt-2 text-sm font-medium">{menu.description}</p>}
        </header>

        {menus.length > 1 && (
          <nav className="flex gap-2 overflow-x-auto px-5 pb-3" aria-label="Cardápios">
            {menus.map((m) => (
              <Link key={m.id} href={`/menu/${params.slug}?m=${m.id}`} aria-current={m.id === menu.id ? "page" : undefined}
                className="shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium"
                style={m.id === menu.id ? { backgroundColor: accent, color: onAccent, borderColor: accent } : undefined}>{m.name}</Link>
            ))}
          </nav>
        )}

        {categories.length > 1 && (
          <nav className="sticky top-0 z-10 flex gap-2 overflow-x-auto border-y border-ink-100 bg-white/95 px-5 py-2.5 backdrop-blur" aria-label="Categorias">
            {categories.map((c) => <a key={c.id} href={`#c-${c.id}`} className="shrink-0 rounded-full bg-ink-50 px-3 py-1 text-sm font-medium hover:bg-ink-100">{c.name}</a>)}
          </nav>
        )}

        <main className="space-y-8 px-5 py-6">
          {categories.map((c) => {
            const items = products.filter((p) => p.category_id === c.id);
            if (!items.length) return null;
            return (
              <section key={c.id} id={`c-${c.id}`} className="scroll-mt-16">
                <h2 className="text-lg font-bold">{c.name}</h2>
                {c.description && <p className="text-sm text-ink-600">{c.description}</p>}
                <ul className="mt-3 divide-y divide-ink-100">
                  {items.map((p) => (
                    <li key={p.id} className={`flex gap-4 py-4 ${p.is_available ? "" : "opacity-55"}`}>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold">{p.name}</h3>
                        {p.description && <p className="mt-0.5 text-sm text-ink-600">{p.description}</p>}
                        <p className="mt-1.5 text-sm font-semibold">
                          {p.is_available ? (p.price_cents != null ? formatBRL(p.price_cents) : null) : <span className="font-medium text-ink-600">Indisponível no momento</span>}
                        </p>
                      </div>
                      {p.image_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image_url} alt={p.name} loading="lazy" className="h-24 w-24 shrink-0 rounded-xl object-cover" />
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          <p className="pt-4 text-center text-xs text-ink-400">Cardápio criado com <Link href="/" className="font-medium underline">MenuIA</Link></p>
        </main>
      </div>

      {wa && (
        <div className="fixed inset-x-0 bottom-0 z-20 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <a href={wa} target="_blank" rel="noopener noreferrer"
            className="mx-auto flex max-w-2xl items-center justify-center gap-2 rounded-xl py-3.5 font-semibold shadow-lg"
            style={{ backgroundColor: accent, color: onAccent }}>
            <MessageCircle className="h-5 w-5" />Pedir pelo WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}
