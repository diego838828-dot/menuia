import { publicEnv } from "@/lib/env";

/** Só aceita URLs de imagens que estejam na pasta do próprio usuário no bucket do projeto. */
export function isOwnImageUrl(url: string | null | undefined, userId: string) {
  if (!url) return true;
  return url.startsWith(`${publicEnv.supabaseUrl}/storage/v1/object/public/menu-images/${userId}/`);
}
