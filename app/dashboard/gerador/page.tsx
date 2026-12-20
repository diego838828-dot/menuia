import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState } from "@/components/ui/card";
import { linkButtonClass } from "@/components/ui/button";
import { AiGenerator } from "@/components/dashboard/ai-generator";

export const metadata = { title: "Gerador de IA" };

export default async function Page() {
  const s = await requireSession();
  const { data: restaurants } = await createClient().from("restaurants").select("id, name, establishment_type, cuisine_type").eq("owner_id", s.userId).order("created_at");

  return (
    <>
      <PageHeader title="Gerador de IA" description="Informe seus pratos e a IA cria nomes, descrições e categorias. Você revisa e edita tudo antes de salvar." />
      {!restaurants?.length ? (
        <EmptyState title="Cadastre um restaurante primeiro" text="O cardápio gerado fica vinculado a um restaurante."
          action={<Link href="/dashboard/restaurantes/novo" className={linkButtonClass()}>Cadastrar restaurante</Link>} />
      ) : (
        <AiGenerator restaurants={restaurants.map((r) => ({ id: r.id, name: r.name, type: r.establishment_type ?? "", cuisine: r.cuisine_type ?? "" }))} />
      )}
    </>
  );
}
