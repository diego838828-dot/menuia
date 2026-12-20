"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { loginSchema, signupSchema, resetSchema } from "@/lib/validation/schemas";
import { safeNext } from "@/lib/safe-redirect";
import { publicEnv } from "@/lib/env";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";

function authMessage(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (m.includes("already registered")) return "Este e-mail já possui cadastro. Entre ou recupere a senha.";
  if (m.includes("email not confirmed")) return "Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.";
  if (m.includes("rate limit")) return "Muitas tentativas. Aguarde alguns minutos.";
  if (m.includes("password")) return "A senha não atende aos requisitos de segurança.";
  return "Não foi possível concluir a ação. Tente novamente.";
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { notify } = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });

  const onSubmit = handleSubmit(async (v) => {
    const { error } = await createClient().auth.signInWithPassword(v);
    if (error) return notify("error", authMessage(error.message));
    router.replace(safeNext(params.get("next")));
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div><h1 className="text-2xl font-bold">Entrar</h1><p className="mt-1 text-sm text-ink-600">Acesse o painel do seu restaurante.</p></div>
      <Field label="E-mail" error={errors.email?.message}><Input type="email" autoComplete="email" invalid={!!errors.email} {...register("email")} /></Field>
      <Field label="Senha" error={errors.password?.message}><Input type="password" autoComplete="current-password" invalid={!!errors.password} {...register("password")} /></Field>
      <div className="text-right -mt-2"><Link href="/recuperar-senha" className="text-sm text-lime-700 hover:underline">Esqueci minha senha</Link></div>
      <Button type="submit" loading={isSubmitting} className="w-full">Entrar</Button>
      <p className="text-sm text-center text-ink-600">Ainda não tem conta? <Link href="/cadastro" className="font-semibold text-lime-700 hover:underline">Começar gratuitamente</Link></p>
    </form>
  );
}

export function SignupForm() {
  const { notify } = useToast();
  const [sent, setSent] = useState(false);
  const router = useRouter();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof signupSchema>>({ resolver: zodResolver(signupSchema) });

  const onSubmit = handleSubmit(async (v) => {
    const { data, error } = await createClient().auth.signUp({
      email: v.email, password: v.password,
      options: { data: { full_name: v.fullName }, emailRedirectTo: `${publicEnv.appUrl}/auth/callback?next=/dashboard` },
    });
    if (error) return notify("error", authMessage(error.message));
    if (data.session) { router.replace("/dashboard"); router.refresh(); return; }
    setSent(true);
  });

  if (sent) return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Confirme seu e-mail</h1>
      <p className="text-sm text-ink-600">Enviamos um link de confirmação. Depois de confirmar, é só entrar e criar seu primeiro cardápio.</p>
      <Link href="/login" className="text-sm font-semibold text-lime-700 hover:underline">Ir para o login</Link>
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div><h1 className="text-2xl font-bold">Criar conta</h1><p className="mt-1 text-sm text-ink-600">Plano gratuito, sem cartão de crédito.</p></div>
      <Field label="Seu nome" error={errors.fullName?.message}><Input autoComplete="name" invalid={!!errors.fullName} {...register("fullName")} /></Field>
      <Field label="E-mail" error={errors.email?.message}><Input type="email" autoComplete="email" invalid={!!errors.email} {...register("email")} /></Field>
      <Field label="Senha" hint="Mínimo de 8 caracteres" error={errors.password?.message}><Input type="password" autoComplete="new-password" invalid={!!errors.password} {...register("password")} /></Field>
      <Button type="submit" loading={isSubmitting} className="w-full">Criar conta</Button>
      <p className="text-sm text-center text-ink-600">Já tem conta? <Link href="/login" className="font-semibold text-lime-700 hover:underline">Entrar</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const { notify } = useToast();
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema) });

  const onSubmit = handleSubmit(async (v) => {
    const { error } = await createClient().auth.resetPasswordForEmail(v.email, {
      redirectTo: `${publicEnv.appUrl}/auth/callback?next=/redefinir-senha`,
    });
    if (error && error.message.toLowerCase().includes("rate limit")) return notify("error", authMessage(error.message));
    setSent(true); // mesma resposta exista ou não a conta, para não revelar cadastros
  });

  if (sent) return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Verifique seu e-mail</h1>
      <p className="text-sm text-ink-600">Se houver uma conta com esse e-mail, enviamos um link para criar uma nova senha.</p>
      <Link href="/login" className="text-sm font-semibold text-lime-700 hover:underline">Voltar ao login</Link>
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div><h1 className="text-2xl font-bold">Recuperar senha</h1><p className="mt-1 text-sm text-ink-600">Informe seu e-mail para receber o link.</p></div>
      <Field label="E-mail" error={errors.email?.message}><Input type="email" autoComplete="email" invalid={!!errors.email} {...register("email")} /></Field>
      <Button type="submit" loading={isSubmitting} className="w-full">Enviar link</Button>
      <p className="text-sm text-center"><Link href="/login" className="text-lime-700 hover:underline">Voltar ao login</Link></p>
    </form>
  );
}

const newPasswordSchema = z.object({ password: z.string().min(8, "Mínimo de 8 caracteres"), confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "As senhas não conferem" });

export function NewPasswordForm() {
  const router = useRouter();
  const { notify } = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof newPasswordSchema>>({ resolver: zodResolver(newPasswordSchema) });

  const onSubmit = handleSubmit(async (v) => {
    const { error } = await createClient().auth.updateUser({ password: v.password });
    if (error) return notify("error", authMessage(error.message));
    notify("success", "Senha atualizada.");
    router.replace("/dashboard");
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div><h1 className="text-2xl font-bold">Nova senha</h1><p className="mt-1 text-sm text-ink-600">Escolha uma senha com pelo menos 8 caracteres.</p></div>
      <Field label="Nova senha" error={errors.password?.message}><Input type="password" autoComplete="new-password" invalid={!!errors.password} {...register("password")} /></Field>
      <Field label="Confirmar senha" error={errors.confirm?.message}><Input type="password" autoComplete="new-password" invalid={!!errors.confirm} {...register("confirm")} /></Field>
      <Button type="submit" loading={isSubmitting} className="w-full">Salvar nova senha</Button>
    </form>
  );
}
