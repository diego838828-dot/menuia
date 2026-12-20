import Link from "next/link";
import clsx from "clsx";

export const PAGE_SIZE = 25;

export function Badge({ tone, children }: { tone: "lime" | "gray" | "red" | "amber"; children: React.ReactNode }) {
  const t = { lime: "bg-lime-100 text-lime-800", gray: "bg-ink-100 text-ink-600", red: "bg-red-100 text-red-700", amber: "bg-amber-100 text-amber-800" }[tone];
  return <span className={clsx("inline-block rounded-full px-2 py-0.5 text-xs font-medium", t)}>{children}</span>;
}

export function Pager({ base, page, total, params = {} }: { base: string; page: number; total: number; params?: Record<string, string | undefined> }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
    q.set("page", String(p));
    return `${base}?${q}`;
  };
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-ink-600">
      <span>{total} {total === 1 ? "registro" : "registros"}</span>
      <div className="flex items-center gap-3">
        {page > 1 ? <Link className="font-medium text-lime-700 hover:underline" href={href(page - 1)}>Anterior</Link> : <span className="text-ink-200">Anterior</span>}
        <span>Página {page} de {pages}</span>
        {page < pages ? <Link className="font-medium text-lime-700 hover:underline" href={href(page + 1)}>Próxima</Link> : <span className="text-ink-200">Próxima</span>}
      </div>
    </div>
  );
}

export const th = "p-3 text-left font-medium text-ink-600";
export const td = "p-3 align-middle";
export const pageNum = (v?: string) => Math.max(1, Number.parseInt(v ?? "1", 10) || 1);
export const range = (page: number) => [(page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1] as const;
/** Remove caracteres que têm sentido na sintaxe de filtros do PostgREST. */
export const safeSearch = (q?: string) => (q ?? "").replace(/[^a-zA-Z\u00C0-\u00FF0-9@._\s-]/g, "").trim().slice(0, 60);
