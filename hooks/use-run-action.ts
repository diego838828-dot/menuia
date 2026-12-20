"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "@/types";

/** Executa uma server action com estado de carregamento, mensagem de erro/sucesso e refresh da tela. */
export function useRunAction() {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult<unknown>>, successMessage?: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return notify("error", r.error);
      if (successMessage) notify("success", successMessage);
      router.refresh();
    });
  return { run, pending };
}
