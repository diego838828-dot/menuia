"use client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function CopyLink({ url }: { url: string }) {
  const { notify } = useToast();
  return (
    <Button variant="outline" size="sm" onClick={async () => {
      try { await navigator.clipboard.writeText(url); notify("success", "Link copiado."); }
      catch { notify("error", "Não foi possível copiar. Selecione o link e copie manualmente."); }
    }}>Copiar link</Button>
  );
}
