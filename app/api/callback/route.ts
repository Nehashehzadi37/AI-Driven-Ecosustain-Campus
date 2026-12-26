import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Email ki link ke baad admin seedha login page ki "new password" screen par jati hai
const RESET_PATH = "/login?reset=1";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${RESET_PATH}`);
    }
  }

  // link invalid ya expire: login page par wapas
  return NextResponse.redirect(`${origin}${RESET_PATH}`);
}