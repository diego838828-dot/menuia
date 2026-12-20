import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";

/** Cliente anônimo sem cookies, para páginas públicas que podem ser cacheadas. Respeita RLS. */
export function createPublicClient() {
  return createClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
