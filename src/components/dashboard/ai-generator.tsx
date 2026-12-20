"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { parsePriceToCents } from "@/lib/money";
import { saveGeneratedMenu } from "@/app/dashboard/gerador/actions";
import type { AiOutput } from "@/lib/validation/schemas";

type Restaurant = { id: string; name: string; type: string; cuisine: string };
type Dish = { name: string; ingredients: string; price: string };
type EditProduct = { name: string; description: string; price: string; priceIsSuggestion: boolean; originalPrice: string };
type Edit = { tagline: string; categories: { name: string; products: EditProduct[] }[] };

const centsToStr = (c: number | null) => (c == null ? "" : (c / 100).toFixed(2).replace(".", ","));
const emptyDish = (): Dish => ({ name: "", ingredients: "", price: "" });

export function AiGenerator({ restaurants }: { restaurants: Restaurant[] }) {
  const router = useRouter();
  const { notify } = useToast();
  const [rid, setRid] = useState(restaurants[0].id);
  const r = restaurants.find((x) => x.id === rid)!;
  const [type, setType] = useState(r.type);
  const [cuisine, setCuisine] = useState(r.cuisine);
  const [style, setStyle] = useState("Moderno e acolhedor");
  const [dishes, setDishes] = useState<Dish[]>([emptyDish()]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [edit, setEdit] = useState<Edit | null>(null);
  const [menuName, setMenuName] = useState("Cardápio principal");
  const [errors, setErrors] = useState<string | null>(null);

  function pickRestaurant(id: string) {
    const n = restaurants.find((x) => x.id === id)!;
    setRid(id); setType(n.type); setCuisine(n.cuisine);
  }
  const setDish = (i: number, patch: Partial<Dish>) => setDishes((d) => d.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setErrors(null);
    const filled = dishes.filter((d) => d.name.trim());
    if (!filled.length) return setErrors("Informe ao menos um prato.");
    if (type.trim().length < 2 || cuisine.trim().length < 2) return setErrors("Preencha o tipo de estabelecimento e a culinária.");

    const parsed = filled.map((d) => ({ name: d.name.trim(), ingredients: d.ingredients.trim(), priceCents: parsePriceToCents(d.price) }));
    if (parsed.some((d) => d.priceCents === "invalid")) return setErrors("Há um preço inválido. Use o formato 25,90.");

    setLoading(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantId: rid, restaurantName: r.name, establishmentType: type, cuisineType: cuisine, style, dishes: parsed }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return notify("error", json.error ?? "Não foi possível gerar o cardápio.");
      const out = json.data as AiOutput;
      setEdit({
        tagline: out.tagline,
        categories: out.categories.map((c) => ({
          name: c.name,
          products: c.products.map((p) => ({ name: p.name, description: p.description, price: centsToStr(p.priceCents), priceIsSuggestion: p.priceIsSuggestion, originalPrice: centsToStr(p.priceCents) })),
        })),
      });
      notify("success", "Cardápio gerado. Revise antes de salvar.");
    } catch {
      notify("error", "Falha de conexão. Tente novamente.");
    } finally { setLoading(false); }
  }

  const patchProduct = (ci: number, pi: number, patch: Partial<EditProduct>) =>
    setEdit((e) => e && ({ ...e, categories: e.categories.map((c, i) => i !== ci ? c : { ...c, products: c.products.map((p, j) => j !== pi ? p : { ...p, ...patch }) }) }));

  async function save() {
    if (!edit) return;
    const categories = [];
    for (const c of edit.categories) {
      const products = [];
      for (const p of c.products) {
        const cents = parsePriceToCents(p.price);
        if (cents === "invalid") return notify("error", `Preço inválido em "${p.name}".`);
        // Preço alterado pelo usuário deixa de ser sugestão: passa a ser valor definido por ele.
        const stillSuggestion = p.priceIsSuggestion && p.price === p.originalPrice;
        products.push({ name: p.name, description: p.description, priceCents: cents, priceIsSuggestion: stillSuggestion });
      }
      if (products.length) categories.push({ name: c.name, products });
    }
    if (!categories.length) return notify("error", "O cardápio precisa ter ao menos um produto.");
    setSaving(true);
    const res = await saveGeneratedMenu({ restaurantId: rid, menuName, output: { tagline: edit.tagline, intro: "", categories } });
    setSaving(false);
    if (!res.ok) return notify("error", res.error);
    notify("success", "Cardápio salvo como rascunho.");
    router.push(`/dashboard/cardapios/${res.data!.id}`);
    router.refresh();
  }

  if (edit) {
    const suggested = edit.categories.flatMap((c) => c.products).filter((p) => p.priceIsSuggestion && p.price === p.originalPrice).length;
    return (
      <div className="space-y-6 max-w-3xl">
        <Card className="p-5 space-y-4">
          <Field label="Nome do cardápio"><Input value={menuName} onChange={(e) => setMenuName(e.target.value)} /></Field>
          <Field label="Frase de destaque"><Input value={edit.tagline} onChange={(e) => setEdit({ ...edit, tagline: e.target.value })} /></Field>
        </Card>
        {suggested > 0 && (
          <p className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900">
            {suggested} {suggested === 1 ? "preço foi sugerido" : "preços foram sugeridos"} pela IA com base no mercado. Ajuste cada valor para o seu preço real: o cardápio só poderá ser publicado depois que todos forem confirmados.
          </p>
        )}
        {edit.categories.map((c, ci) => (
          <section key={ci} className="rounded-xl border border-ink-100">
            <header className="flex items-center gap-2 border-b border-ink-100 bg-ink-50 px-4 py-3 rounded-t-xl">
              <Input aria-label="Nome da categoria" className="h-9 font-semibold" value={c.name} onChange={(e) => setEdit({ ...edit, categories: edit.categories.map((x, i) => i === ci ? { ...x, name: e.target.value } : x) })} />
              <Button variant="ghost" size="sm" aria-label="Remover categoria" onClick={() => setEdit({ ...edit, categories: edit.categories.filter((_, i) => i !== ci) })}><Trash2 className="h-4 w-4 text-red-600" /></Button>
            </header>
            <ul className="divide-y divide-ink-100">
              {c.products.map((p, pi) => (
                <li key={pi} className="grid gap-3 p-4 sm:grid-cols-[1fr_130px_auto]">
                  <div className="space-y-2">
                    <Input aria-label="Nome do prato" value={p.name} onChange={(e) => patchProduct(ci, pi, { name: e.target.value })} />
                    <Textarea aria-label="Descrição" className="min-h-[64px]" value={p.description} onChange={(e) => patchProduct(ci, pi, { description: e.target.value })} />
                  </div>
                  <div>
                    <Input aria-label="Preço em reais" inputMode="decimal" placeholder="Sem preço" value={p.price} onChange={(e) => patchProduct(ci, pi, { price: e.target.value })} />
                    {p.priceIsSuggestion && p.price === p.originalPrice && <span className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">Sugestão da IA</span>}
                  </div>
                  <Button variant="ghost" size="sm" aria-label="Remover prato" onClick={() => setEdit({ ...edit, categories: edit.categories.map((x, i) => i === ci ? { ...x, products: x.products.filter((_, j) => j !== pi) } : x) })}><Trash2 className="h-4 w-4 text-red-600" /></Button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <div className="flex flex-wrap gap-3">
          <Button loading={saving} onClick={save}>Salvar como rascunho</Button>
          <Button variant="outline" onClick={() => setEdit(null)} disabled={saving}>Voltar e gerar de novo</Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={generate} className="space-y-6 max-w-3xl" noValidate>
      <Card className="p-5 grid gap-4 sm:grid-cols-2">
        {restaurants.length > 1 && (
          <Field label="Restaurante">
            <select value={rid} onChange={(e) => pickRestaurant(e.target.value)} className="h-10 w-full rounded-lg border border-ink-200 bg-white px-3 text-sm">
              {restaurants.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="Tipo de estabelecimento"><Input value={type} onChange={(e) => setType(e.target.value)} placeholder="Pizzaria, hamburgueria…" /></Field>
        <Field label="Tipo de culinária"><Input value={cuisine} onChange={(e) => setCuisine(e.target.value)} placeholder="Italiana, japonesa…" /></Field>
        <Field label="Estilo desejado" hint="Ex.: sofisticado, divertido, familiar"><Input value={style} onChange={(e) => setStyle(e.target.value)} /></Field>
      </Card>

      <div className="space-y-3">
        <h2 className="font-semibold">Pratos</h2>
        {dishes.map((d, i) => (
          <Card key={i} className="grid gap-3 p-4 sm:grid-cols-[1fr_1.4fr_110px_auto] items-end">
            <Field label="Nome"><Input value={d.name} onChange={(e) => setDish(i, { name: e.target.value })} /></Field>
            <Field label="Ingredientes"><Input value={d.ingredients} onChange={(e) => setDish(i, { ingredients: e.target.value })} placeholder="Separe por vírgula" /></Field>
            <Field label="Preço" hint="Opcional"><Input inputMode="decimal" value={d.price} onChange={(e) => setDish(i, { price: e.target.value })} /></Field>
            <Button type="button" variant="ghost" aria-label="Remover prato" disabled={dishes.length === 1} onClick={() => setDishes(dishes.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
          </Card>
        ))}
        <Button type="button" variant="outline" size="sm" disabled={dishes.length >= 40} onClick={() => setDishes([...dishes, emptyDish()])}><Plus className="h-4 w-4" />Adicionar prato</Button>
      </div>

      {errors && <p className="text-sm text-red-600" role="alert">{errors}</p>}
      <Button type="submit" size="lg" loading={loading}><Sparkles className="h-4 w-4" />{loading ? "Gerando…" : "Gerar cardápio"}</Button>
      {loading && <p className="text-sm text-ink-600">Isso leva alguns segundos.</p>}
    </form>
  );
}
