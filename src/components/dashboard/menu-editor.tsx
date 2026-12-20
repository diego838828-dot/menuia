"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { Button, linkButtonClass } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ImageUpload } from "@/components/dashboard/image-upload";
import { useToast } from "@/components/ui/toast";
import { formatBRL, parsePriceToCents } from "@/lib/money";
import { useRunAction } from "@/hooks/use-run-action";
import * as A from "@/app/dashboard/cardapios/actions";

export type EditorProduct = { id: string; name: string; description: string; ingredients: string; priceCents: number | null; priceIsSuggestion: boolean; imageUrl: string | null; isAvailable: boolean };
export type EditorMenu = { id: string; name: string; description: string; isPublished: boolean; restaurantName: string; slug: string; categories: { id: string; name: string; products: EditorProduct[] }[] };

export function MenuEditor({ menu, userId }: { menu: EditorMenu; userId: string }) {
  const router = useRouter();
  const { run, pending } = useRunAction();
  const [name, setName] = useState(menu.name);
  const [description, setDescription] = useState(menu.description);
  const [newCat, setNewCat] = useState("");
  const [editing, setEditing] = useState<{ categoryId: string; product: EditorProduct | null } | null>(null);
  const total = menu.categories.reduce((n, c) => n + c.products.length, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{menu.name}</h1>
          <p className="mt-1 text-sm text-ink-600">{menu.restaurantName} · {total} {total === 1 ? "produto" : "produtos"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {menu.isPublished && <Link href={`/menu/${menu.slug}`} target="_blank" className={linkButtonClass("outline")}><ExternalLink className="h-4 w-4" />Ver cardápio</Link>}
          <Button variant={menu.isPublished ? "outline" : "primary"} loading={pending} onClick={() => run(() => A.setMenuPublished(menu.id, !menu.isPublished), menu.isPublished ? "Cardápio despublicado." : "Cardápio publicado.")}>
            {menu.isPublished ? "Despublicar" : "Publicar"}
          </Button>
        </div>
      </div>

      <Card className="p-5 grid gap-4 sm:grid-cols-[1fr_1fr_auto] items-end">
        <Field label="Nome do cardápio"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Descrição"><Input value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        <Button variant="dark" loading={pending} onClick={() => run(() => A.updateMenu(menu.id, { name, description }), "Cardápio salvo.")}>Salvar</Button>
      </Card>

      {!menu.categories.length && <EmptyState title="Comece pelas categorias" text="Crie categorias como Entradas, Pratos principais e Bebidas. Depois adicione os produtos em cada uma." />}

      <div className="space-y-6">
        {menu.categories.map((c, ci) => (
          <section key={c.id} className="rounded-xl border border-ink-100">
            <header className="flex flex-wrap items-center gap-2 border-b border-ink-100 bg-ink-50 px-4 py-3 rounded-t-xl">
              <CategoryTitle id={c.id} name={c.name} run={run} />
              <div className="ml-auto flex items-center gap-1">
                <Button variant="ghost" size="sm" aria-label="Mover categoria para cima" disabled={ci === 0 || pending} onClick={() => run(() => A.moveCategory(c.id, "up"))}><ArrowUp className="h-4 w-4" /></Button>
                <Button variant="ghost" size="sm" aria-label="Mover categoria para baixo" disabled={ci === menu.categories.length - 1 || pending} onClick={() => run(() => A.moveCategory(c.id, "down"))}><ArrowDown className="h-4 w-4" /></Button>
                <Button variant="ghost" size="sm" aria-label="Excluir categoria" onClick={() => window.confirm(`Excluir a categoria "${c.name}" e seus produtos?`) && run(() => A.deleteCategory(c.id), "Categoria excluída.")}><Trash2 className="h-4 w-4 text-red-600" /></Button>
                <Button size="sm" onClick={() => setEditing({ categoryId: c.id, product: null })}><Plus className="h-4 w-4" />Produto</Button>
              </div>
            </header>
            {!c.products.length ? <p className="p-4 text-sm text-ink-600">Nenhum produto nesta categoria.</p> : (
              <ul className="divide-y divide-ink-100">
                {c.products.map((p, pi) => (
                  <li key={p.id} className={`flex items-center gap-3 p-4 ${p.isAvailable ? "" : "opacity-60"}`}>
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-ink-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {p.imageUrl && <img src={p.imageUrl} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{p.name}</p>
                      <p className="text-sm text-ink-600">{p.priceCents != null ? formatBRL(p.priceCents) : "Sem preço"}{p.priceIsSuggestion && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">preço sugerido pela IA</span>}{!p.isAvailable && <span className="ml-2 text-xs">Indisponível</span>}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button variant="ghost" size="sm" aria-label="Mover para cima" disabled={pi === 0 || pending} onClick={() => run(() => A.moveProduct(p.id, "up"))}><ArrowUp className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" aria-label="Mover para baixo" disabled={pi === c.products.length - 1 || pending} onClick={() => run(() => A.moveProduct(p.id, "down"))}><ArrowDown className="h-4 w-4" /></Button>
                      <Button variant="outline" size="sm" onClick={() => run(() => A.setProductAvailable(p.id, !p.isAvailable))}>{p.isAvailable ? "Pausar" : "Reativar"}</Button>
                      <Button variant="outline" size="sm" aria-label={`Editar ${p.name}`} onClick={() => setEditing({ categoryId: c.id, product: p })}><Pencil className="h-4 w-4" /></Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <form className="flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); if (!newCat.trim()) return; run(() => A.createCategory({ menuId: menu.id, name: newCat }), "Categoria criada."); setNewCat(""); }}>
        <Input placeholder="Nova categoria (ex.: Sobremesas)" value={newCat} onChange={(e) => setNewCat(e.target.value)} aria-label="Nome da nova categoria" />
        <Button type="submit" variant="dark" loading={pending}>Adicionar</Button>
      </form>

      <div className="border-t border-ink-100 pt-6">
        <Button variant="danger" size="sm" onClick={() => window.confirm("Excluir este cardápio e todos os produtos?") && run(async () => { const r = await A.deleteMenu(menu.id); if (r.ok) router.push("/dashboard/cardapios"); return r; }, "Cardápio excluído.")}>Excluir cardápio</Button>
      </div>

      {editing && <ProductDialog menuId={menu.id} userId={userId} state={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function CategoryTitle({ id, name, run }: { id: string; name: string; run: ReturnType<typeof useRunAction>["run"] }) {
  const [edit, setEdit] = useState(false);
  const [val, setVal] = useState(name);
  if (!edit) return <button className="font-semibold hover:underline" onClick={() => setEdit(true)} title="Renomear">{name}</button>;
  return (
    <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); run(() => A.renameCategory(id, val), "Categoria renomeada."); setEdit(false); }}>
      <Input autoFocus value={val} onChange={(e) => setVal(e.target.value)} className="h-8" aria-label="Nome da categoria" />
      <Button type="submit" size="sm">Salvar</Button>
    </form>
  );
}

function ProductDialog({ menuId, userId, state, onClose }: { menuId: string; userId: string; state: { categoryId: string; product: EditorProduct | null }; onClose: () => void }) {
  const p = state.product;
  const router = useRouter();
  const { notify } = useToast();
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({
    name: p?.name ?? "", description: p?.description ?? "", ingredients: p?.ingredients ?? "",
    price: p?.priceCents != null ? (p.priceCents / 100).toFixed(2).replace(".", ",") : "",
    imageUrl: p?.imageUrl ?? (null as string | null), isAvailable: p?.isAvailable ?? true,
  });
  const [errs, setErrs] = useState<Record<string, string>>({});

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const cents = parsePriceToCents(f.price);
    if (cents === "invalid") return setErrs({ price: "Preço inválido. Use o formato 25,90" });
    if (!f.name.trim()) return setErrs({ name: "Informe o nome do produto" });
    setBusy(true);
    const res = await A.saveProduct(p?.id ?? null, { menuId, categoryId: state.categoryId, name: f.name, description: f.description, ingredients: f.ingredients, priceCents: cents, isAvailable: f.isAvailable, imageUrl: f.imageUrl });
    setBusy(false);
    if (!res.ok) return notify("error", res.error);
    notify("success", p ? "Produto salvo." : "Produto adicionado.");
    onClose(); router.refresh();
  }

  async function remove() {
    if (!p || !window.confirm(`Excluir "${p.name}"?`)) return;
    setBusy(true);
    const res = await A.deleteProduct(p.id);
    setBusy(false);
    if (!res.ok) return notify("error", res.error);
    notify("success", "Produto excluído.");
    onClose(); router.refresh();
  }

  return (
    <div className="fixed inset-0 z-40 grid place-items-end sm:place-items-center bg-ink-900/50 p-0 sm:p-4" role="dialog" aria-modal="true" aria-label={p ? "Editar produto" : "Novo produto"}>
      <form onSubmit={submit} className="max-h-[92vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white p-6" noValidate>
        <h2 className="text-lg font-bold">{p ? "Editar produto" : "Novo produto"}</h2>
        <Field label="Nome" error={errs.name}><Input autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} invalid={!!errs.name} /></Field>
        <Field label="Descrição"><Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <Field label="Ingredientes" hint="Separe por vírgula"><Input value={f.ingredients} onChange={(e) => setF({ ...f, ingredients: e.target.value })} /></Field>
        <Field label="Preço (R$)" hint="Deixe vazio para não exibir preço" error={errs.price}><Input inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} invalid={!!errs.price} /></Field>
        <ImageUpload label="Foto" userId={userId} value={f.imageUrl} onChange={(u) => setF({ ...f, imageUrl: u })} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isAvailable} onChange={(e) => setF({ ...f, isAvailable: e.target.checked })} className="h-4 w-4 accent-lime-600" />Disponível no cardápio</label>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button type="submit" loading={busy}>Salvar</Button>
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          {p && <Button type="button" variant="danger" className="ml-auto" onClick={remove} disabled={busy}>Excluir</Button>}
        </div>
      </form>
    </div>
  );
}
