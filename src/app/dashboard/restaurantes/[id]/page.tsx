import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { RestaurantForm } from "@/components/dashboard/restaurant-form";

export const metadata = { title: "Editar restaurante" };

export default async function Page({ params }: { params: { id: string } }) {
  const s = await requireSession();
  const { data: r } = await createClient().from("restaurants").select("*").eq("id", params.id).eq("owner_id", s.userId).maybeSingle();
  if (!r) notFound();
  return (
    <>
      <PageHeader title={r.name} />
      <RestaurantForm userId={s.userId} restaurantId={r.id} initial={{
        name: r.name, slug: r.slug, establishmentType: r.establishment_type ?? "", cuisineType: r.cuisine_type ?? "",
        description: r.description ?? "", whatsapp: r.whatsapp ?? "", primaryColor: r.primary_color, logoUrl: r.logo_url, coverUrl: r.cover_url,
      }} />
    </>
  );
}
