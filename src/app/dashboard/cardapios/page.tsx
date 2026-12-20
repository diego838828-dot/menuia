import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, EmptyState } from "@/components/ui/card";
import { linkButtonClass } from "@/components/ui/button";

export const metadata = { title: "Cardápios" };

export default async function Page() {
  const s = await requireSession();
  const db = createClient();
  const { count: restaurantCount } = await db.from("restaurants").select("id", { count: "exact", head: true }).eq("owner_id", s.userId);
  const { data: menus } = await db.from("menus").select("id, name, is_published, restaurants!inner(name, slug, owner_id)").eq("restaurants.owner_id", s.userId).order("created_at");

  const action = restaurantCount ? <Link href="/dashboard/cardapios/novo" className={linkButtonClass()}>Novo cardápio</Link> : null;

  return (
    <>
      <PageHeader title="Cardápios" description="Monte as categorias e os produtos, e publique quando estiver pronto." action={action} />
      {!restaurantCount ? (
        <EmptyState title="Cadastre um restaurante primeiro" text="O cardápio pertence a um restaurante, que define o endereço público."
          action={<Link href="/dashboard/restaurantes/novo" className={linkButtonClass()}>Cadastrar restaurante</Link>} />
      ) : !menus?.length ? (
        <EmptyState title="Nenhum cardápio ainda" text="Crie manualmente ou use o Gerador de IA para começar com nomes e descrições prontos."
          action={<div className="flex gap-2"><Link href="/dashboard/cardapios/novo" className={linkButtonClass()}>Criar cardápio</Link><Link href="/dashboard/gerador" className={linkButtonClass("outline")}>Usar a IA</Link></div>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {menus.map((m) => {
            const r = m.restaurants as unknown as { name: string; slug: string };
            return (
              <Card key={m.id} className="p-4 flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{m.name}</p>
                  <p className="truncate text-sm text-ink-600">{r.name}</p>
                  <span className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${m.is_published ? "bg-lime-100 text-lime-800" : "bg-ink-100 text-ink-600"}`}>{m.is_published ? "Publicado" : "Rascunho"}</span>
                </div>
                <Link href={`/dashboard/cardapios/${m.id}`} className={linkButtonClass("outline", "sm")}>Editar</Link>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
