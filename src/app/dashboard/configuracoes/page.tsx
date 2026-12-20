import { requireSession } from "@/lib/auth";
import { PageHeader } from "@/components/dashboard/page-header";
import { SettingsForms } from "@/components/dashboard/settings-forms";

export const metadata = { title: "Configurações" };

export default async function Page() {
  const s = await requireSession();
  return (<><PageHeader title="Configurações" /><SettingsForms userId={s.userId} email={s.email} fullName={s.fullName ?? ""} /></>);
}
