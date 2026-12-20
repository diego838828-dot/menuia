import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, EmptyState } from "@/components/ui/card";
import { linkButtonClass } from "@/components/ui/button";

export const metadata = { title: "Restaurantes" };

export default async function Page() {
  const session = await requireSession();
  const { data: restaurants } = await createClient().from("restaurants").select("id, name, slug, cuisine_type, logo_url").eq("owner_id", session.userId).order("created_at");

  return (
    <>
      <PageHeader title="Restaurantes" description="Cada restaurante tem seus próprios cardápios e um endereço público."
        action={<Link href="/dashboard/restaurantes/novo" className={linkButtonClass()}>Novo restaurante</Link>} />
      {!restaurants?.length ? (
        <EmptyState title="Nenhum restaurante ainda" text="Cadastre o primeiro para começar a montar seu cardápio."
          action={<Link href="/dashboard/restaurantes/novo" className={linkButtonClass()}>Cadastrar restaurante</Link>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {restaurants.map((r) => (
            <Card key={r.id} className="flex items-center gap-4 p-4">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-ink-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.logo_url && <img src={r.logo_url} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{r.name}</p>
                <p className="truncate text-sm text-ink-600">/menu/{r.slug}</p>
              </div>
              <Link href={`/dashboard/restaurantes/${r.id}`} className={linkButtonClass("outline", "sm")}>Editar</Link>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
