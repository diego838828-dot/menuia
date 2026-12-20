import { z } from "zod";

const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_MODEL: z.string().default("gpt-4o-mini"),
  MERCADOPAGO_ACCESS_TOKEN: z.string().min(1),
  MERCADOPAGO_WEBHOOK_SECRET: z.string().min(1),
});

export const publicEnv = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
};

/** Lê variáveis secretas apenas no servidor, com erro claro se faltarem. */
export function serverEnv<K extends keyof z.infer<typeof serverSchema>>(key: K): z.infer<typeof serverSchema>[K] {
  if (typeof window !== "undefined") throw new Error("serverEnv não pode ser usado no navegador");
  const parsed = serverSchema.shape[key].safeParse(process.env[key]);
  if (!parsed.success) throw new Error(`Variável de ambiente ausente ou inválida: ${key}`);
  return parsed.data as z.infer<typeof serverSchema>[K];
}
