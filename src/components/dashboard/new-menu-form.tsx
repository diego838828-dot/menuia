"use client";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { menuSchema } from "@/lib/validation/schemas";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { createMenu } from "@/app/dashboard/cardapios/actions";

type Values = z.infer<typeof menuSchema>;

export function NewMenuForm({ restaurants }: { restaurants: { id: string; name: string }[] }) {
  const router = useRouter();
  const { notify } = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(menuSchema), defaultValues: { restaurantId: restaurants[0]?.id, name: "", description: "" },
  });
  const onSubmit = handleSubmit(async (v) => {
    const res = await createMenu(v);
    if (!res.ok) return notify("error", res.error);
    notify("success", "Cardápio criado.");
    router.push(`/dashboard/cardapios/${res.data!.id}`);
    router.refresh();
  });
  return (
    <form onSubmit={onSubmit} className="space-y-5 max-w-lg" noValidate>
      {restaurants.length > 1 && (
        <Field label="Restaurante">
          <select className="h-10 w-full rounded-lg border border-ink-200 bg-white px-3 text-sm" {...register("restaurantId")}>
            {restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </Field>
      )}
      <Field label="Nome do cardápio" error={errors.name?.message}><Input placeholder="Cardápio principal" invalid={!!errors.name} {...register("name")} /></Field>
      <Field label="Descrição (opcional)" error={errors.description?.message}><Textarea {...register("description")} /></Field>
      <div className="flex gap-3"><Button type="submit" loading={isSubmitting}>Criar cardápio</Button><Button type="button" variant="ghost" onClick={() => router.back()}>Cancelar</Button></div>
    </form>
  );
}
