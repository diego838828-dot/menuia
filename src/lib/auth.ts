import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Session = { userId: string; email: string; fullName: string | null; role: "user" | "super_admin"; isBlocked: boolean };

/** Exige sessão válida; a permissão vem do banco, nunca do cliente. */
export async function requireSession(): Promise<Session> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("full_name, email, role, is_blocked").eq("id", user.id).single();
  if (!profile) redirect("/login");
  return { userId: user.id, email: profile.email, fullName: profile.full_name, role: profile.role, isBlocked: profile.is_blocked };
}

export async function requireSuperAdmin(): Promise<Session> {
  const s = await requireSession();
  if (s.role !== "super_admin" || s.isBlocked) redirect("/dashboard");
  return s;
}
