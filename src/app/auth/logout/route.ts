import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// POST evita logout acidental por prefetch de links.
export async function POST(request: Request) {
  await createClient().auth.signOut();
  return NextResponse.redirect(new URL("/login", request.url), { status: 303 });
}
