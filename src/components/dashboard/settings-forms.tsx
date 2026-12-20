"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";

const nameSchema = z.object({ fullName: z.string().trim().min(2, "Informe seu nome").max(100) });
const passSchema = z.object({ password: z.string().min(8, "Mínimo de 8 caracteres"), confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "As senhas não conferem" });

export function SettingsForms({ userId, email, fullName }: { userId: string; email: string; fullName: string }) {
  const router = useRouter();
  const { notify } = useToast();
  const name = useForm<z.infer<typeof nameSchema>>({ resolver: zodResolver(nameSchema), defaultValues: { fullName } });
  const pass = useForm<z.infer<typeof passSchema>>({ resolver: zodResolver(passSchema) });

  const saveName = name.handleSubmit(async ({ fullName }) => {
    const { error } = await createClient().from("profiles").update({ full_name: fullName }).eq("id", userId);
    if (error) return notify("error", "Não foi possível salvar seu nome.");
    notify("success", "Nome atualizado.");
    router.refresh();
  });

  const savePass = pass.handleSubmit(async ({ password }) => {
    const { error } = await createClient().auth.updateUser({ password });
    if (error) return notify("error", "Não foi possível alterar a senha. Entre novamente e tente de novo.");
    notify("success", "Senha alterada.");
    pass.reset();
  });

  return (
    <div className="max-w-xl space-y-6">
      <Card className="p-5">
        <form onSubmit={saveName} className="space-y-4" noValidate>
          <h2 className="font-semibold">Dados da conta</h2>
          <Field label="E-mail" hint="Para alterar o e-mail, fale com o suporte."><Input value={email} disabled readOnly /></Field>
          <Field label="Nome" error={name.formState.errors.fullName?.message}><Input {...name.register("fullName")} invalid={!!name.formState.errors.fullName} /></Field>
          <Button type="submit" loading={name.formState.isSubmitting}>Salvar</Button>
        </form>
      </Card>
      <Card className="p-5">
        <form onSubmit={savePass} className="space-y-4" noValidate>
          <h2 className="font-semibold">Alterar senha</h2>
          <Field label="Nova senha" error={pass.formState.errors.password?.message}><Input type="password" autoComplete="new-password" {...pass.register("password")} invalid={!!pass.formState.errors.password} /></Field>
          <Field label="Confirmar senha" error={pass.formState.errors.confirm?.message}><Input type="password" autoComplete="new-password" {...pass.register("confirm")} invalid={!!pass.formState.errors.confirm} /></Field>
          <Button type="submit" variant="dark" loading={pass.formState.isSubmitting}>Alterar senha</Button>
        </form>
      </Card>
    </div>
  );
}
