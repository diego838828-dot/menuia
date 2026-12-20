"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { restaurantSchema } from "@/lib/validation/schemas";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ImageUpload } from "@/components/dashboard/image-upload";
import { useToast } from "@/components/ui/toast";
import { createRestaurant, updateRestaurant, deleteRestaurant } from "@/app/dashboard/restaurantes/actions";

const schema = restaurantSchema.extend({ logoUrl: z.string().nullable(), coverUrl: z.string().nullable() });
type Values = z.infer<typeof schema>;

const slugify = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

export function RestaurantForm({ userId, restaurantId, initial }: { userId: string; restaurantId?: string; initial?: Partial<Values> }) {
  const router = useRouter();
  const { notify } = useToast();
  const [slugTouched, setSlugTouched] = useState(!!initial?.slug);
  const [deleting, setDeleting] = useState(false);

  const { register, control, handleSubmit, setValue, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", slug: "", establishmentType: "", cuisineType: "", description: "", whatsapp: "", primaryColor: "#84cc16", logoUrl: null, coverUrl: null, ...initial },
  });

  const onSubmit = handleSubmit(async (values) => {
    const res = restaurantId ? await updateRestaurant(restaurantId, values) : await createRestaurant(values);
    if (!res.ok) {
      Object.entries(res.fieldErrors ?? {}).forEach(([k, m]) => m?.[0] && setError(k as keyof Values, { message: m[0] }));
      if (res.error.includes("endereço")) setError("slug", { message: res.error });
      return notify("error", res.error);
    }
    notify("success", restaurantId ? "Restaurante salvo." : "Restaurante criado.");
    router.push("/dashboard/restaurantes");
    router.refresh();
  });

  async function onDelete() {
    if (!restaurantId) return;
    if (!window.confirm("Excluir este restaurante apaga também todos os cardápios e produtos dele. Continuar?")) return;
    setDeleting(true);
    const res = await deleteRestaurant(restaurantId);
    setDeleting(false);
    if (!res.ok) return notify("error", res.error);
    notify("success", "Restaurante excluído.");
    router.push("/dashboard/restaurantes");
    router.refresh();
  }

  const nameReg = register("name");

  return (
    <form onSubmit={onSubmit} className="space-y-6 max-w-2xl" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nome do restaurante" error={errors.name?.message}>
          <Input invalid={!!errors.name} {...nameReg} onChange={(e) => { nameReg.onChange(e); if (!slugTouched) setValue("slug", slugify(e.target.value), { shouldValidate: false }); }} />
        </Field>
        <Field label="Endereço do cardápio" hint="menuia.com/menu/…" error={errors.slug?.message}>
          <Input invalid={!!errors.slug} {...register("slug", { onChange: () => setSlugTouched(true) })} />
        </Field>
        <Field label="Tipo de estabelecimento" error={errors.establishmentType?.message}><Input placeholder="Pizzaria, lanchonete, bar…" {...register("establishmentType")} /></Field>
        <Field label="Tipo de culinária" error={errors.cuisineType?.message}><Input placeholder="Italiana, japonesa, brasileira…" {...register("cuisineType")} /></Field>
      </div>
      <Field label="Sobre o restaurante" error={errors.description?.message}><Textarea {...register("description")} /></Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="WhatsApp para pedidos" hint="Somente números, com DDI e DDD. Ex.: 5511999998888" error={errors.whatsapp?.message}><Input inputMode="numeric" invalid={!!errors.whatsapp} {...register("whatsapp")} /></Field>
        <Field label="Cor do cardápio" error={errors.primaryColor?.message}><Input type="color" className="p-1" {...register("primaryColor")} /></Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Controller control={control} name="logoUrl" render={({ field }) => <ImageUpload label="Logo" aspect="aspect-square max-w-[200px]" userId={userId} value={field.value} onChange={field.onChange} />} />
        <Controller control={control} name="coverUrl" render={({ field }) => <ImageUpload label="Capa" userId={userId} value={field.value} onChange={field.onChange} />} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={isSubmitting}>{restaurantId ? "Salvar alterações" : "Criar restaurante"}</Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>Cancelar</Button>
        {restaurantId && <Button type="button" variant="danger" loading={deleting} className="ml-auto" onClick={onDelete}>Excluir</Button>}
      </div>
    </form>
  );
}
