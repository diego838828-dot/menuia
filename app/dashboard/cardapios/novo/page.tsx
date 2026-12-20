import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { NewMenuForm } from "@/components/dashboard/new-menu-form";

export const metadata = { title: "Novo cardápio" };

export default async function Page() {
  const s = await requireSession();
  const { data: restaurants } = await createClient().from("restaurants").select("id, name").eq("owner_id", s.userId).order("created_at");
  if (!restaurants?.length) redirect("/dashboard/restaurantes/novo");
  return (<><PageHeader title="Novo cardápio" /><NewMenuForm restaurants={restaurants} /></>);
}
