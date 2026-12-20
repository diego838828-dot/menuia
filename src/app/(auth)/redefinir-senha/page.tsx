import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { NewPasswordForm } from "@/components/auth/auth-forms";
export const metadata = { title: "Nova senha" };
export default async function Page() {
  const { data: { user } } = await createClient().auth.getUser();
  if (!user) redirect("/recuperar-senha");
  return <NewPasswordForm />;
}
