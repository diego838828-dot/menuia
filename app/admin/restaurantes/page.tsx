import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Badge, Pager, td, th, pageNum, range, safeSearch } from "@/components/admin/table-bits";

export const metadata = { title: "Restaurantes" };

export default async function Page({ searchParams }: { searchParams: { q?: string; page?: string } }) {
  const page = pageNum(searchParams.page); const q = safeSearch(searchParams.q);
  const [from, to] = range(page);
  let query = createClient().from("restaurants")
    .select("id, name, slug, created_at, owner:profiles(email, is_blocked), menus(id, is_published)", { count: "exact" })
    .order("created_at", { ascending: false }).range(from, to);
  if (q) query = query.or(`name.ilike.%${q}%,slug.ilike.%${q}%`);
  const { data: rows, count } = await query;

  return (
    <>
      <PageHeader title="Restaurantes" />
      <form className="mb-4 flex max-w-md gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Buscar por nome ou endereço" aria-label="Buscar restaurantes" className="h-10 w-full rounded-lg border border-ink-200 px-3 text-sm" />
        <button className="h-10 rounded-lg bg-ink-900 px-4 text-sm font-semibold text-white">Buscar</button>
      </form>
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-ink-100"><th className={th}>Restaurante</th><th className={th}>Responsável</th><th className={th}>Cardápios</th><th className={th}>Publicados</th><th className={th}>Criado em</th></tr></thead>
          <tbody>
            {rows?.map((r) => {
              const menus = (r.menus ?? []) as { is_published: boolean }[];
              const owner = r.owner as unknown as { email: string; is_blocked: boolean } | null;
              const published = menus.filter((m) => m.is_published).length;
              return (
                <tr key={r.id} className="border-b border-ink-100 last:border-0">
                  <td className={td}><p className="font-medium">{r.name}</p>{published > 0 ? <Link href={`/menu/${r.slug}`} target="_blank" className="text-lime-700 hover:underline">/menu/{r.slug}</Link> : <span className="text-ink-400">/menu/{r.slug}</span>}</td>
                  <td className={td}>{owner?.email ?? "-"} {owner?.is_blocked && <Badge tone="red">Bloqueado</Badge>}</td>
                  <td className={td}>{menus.length}</td><td className={td}>{published}</td>
                  <td className={td}>{new Date(r.created_at).toLocaleDateString("pt-BR")}</td>
                </tr>
              );
            })}
            {!rows?.length && <tr><td className={td} colSpan={5}>Nenhum restaurante encontrado.</td></tr>}
          </tbody>
        </table>
      </Card>
      <Pager base="/admin/restaurantes" page={page} total={count ?? 0} params={{ q }} />
    </>
  );
}
