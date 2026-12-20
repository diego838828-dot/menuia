import { requireSession } from "@/lib/auth";
import { PageHeader } from "@/components/dashboard/page-header";
import { RestaurantForm } from "@/components/dashboard/restaurant-form";

export const metadata = { title: "Novo restaurante" };

export default async function Page() {
  const s = await requireSession();
  return (<><PageHeader title="Novo restaurante" /><RestaurantForm userId={s.userId} /></>);
}
