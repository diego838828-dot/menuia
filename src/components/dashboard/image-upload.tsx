"use client";
import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

const MAX = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export function ImageUpload({ label, value, onChange, userId, aspect = "aspect-video" }: {
  label: string; value: string | null; onChange: (url: string | null) => void; userId: string; aspect?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const { notify } = useToast();

  async function pick(file?: File) {
    if (!file) return;
    if (!TYPES.includes(file.type)) return notify("error", "Use uma imagem JPG, PNG ou WebP.");
    if (file.size > MAX) return notify("error", "A imagem deve ter no máximo 5 MB.");
    setBusy(true);
    const supabase = createClient();
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `${userId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("menu-images").upload(path, file, { contentType: file.type, upsert: false });
    setBusy(false);
    if (error) return notify("error", "Não foi possível enviar a imagem. Tente novamente.");
    onChange(supabase.storage.from("menu-images").getPublicUrl(path).data.publicUrl);
    if (input.current) input.current.value = "";
  }

  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium text-ink-800">{label}</span>
      <div className={`relative ${aspect} w-full overflow-hidden rounded-lg border border-dashed border-ink-200 bg-ink-50`}>
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={label} className="h-full w-full object-cover" />
        ) : (
          <button type="button" onClick={() => input.current?.click()} className="grid h-full w-full place-items-center text-ink-400 hover:text-ink-800">
            <span className="flex flex-col items-center gap-1 text-sm"><ImagePlus className="h-6 w-6" />Enviar imagem</span>
          </button>
        )}
        {value && (
          <button type="button" aria-label={`Remover ${label}`} onClick={() => onChange(null)}
            className="absolute right-2 top-2 rounded-full bg-white/90 p-1 shadow hover:bg-white"><X className="h-4 w-4" /></button>
        )}
      </div>
      <input ref={input} type="file" accept={TYPES.join(",")} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
      {value && <Button type="button" variant="outline" size="sm" loading={busy} onClick={() => input.current?.click()}>Trocar imagem</Button>}
      {!value && busy && <p className="text-xs text-ink-600">Enviando…</p>}
    </div>
  );
}
