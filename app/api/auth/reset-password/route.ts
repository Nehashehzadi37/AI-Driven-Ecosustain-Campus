import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const fail = (msg: string, detail?: string, status = 500) =>
  NextResponse.json({ error: detail ? `${msg} (${detail})` : msg }, { status });

// Database (Supabase) se connection: URL + service role key (.env.local se)
function getDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

// ---------- TEST: browser mein /api/auth/reset-password kholein ----------
export async function GET() {
  const db = getDb();
  if (!db) {
    return NextResponse.json({
      route: "working",
      envOk: false,
      hint: "NEXT_PUBLIC_SUPABASE_URL ya SUPABASE_SERVICE_ROLE_KEY .env.local mein missing hai",
    });
  }
  // profiles table aur uske columns ko sach mein padh kar dekho
  const { data, error } = await db.from("profiles").select("id, email, role, password").limit(50);
  return NextResponse.json({
    route: "working",
    envOk: true,
    dbConnected: !error,
    dbError: error?.message ?? null,
    profilesFound: data?.length ?? 0,
    adminsFound: data?.filter((p) => String(p.role).toLowerCase() === "admin").length ?? 0,
  });
}

// ---------- RESET: email + naya password ----------
export async function POST(request: Request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return fail("Invalid request", undefined, 400);
    }

    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Please enter a valid email.", undefined, 400);
    if (password.length < 8) return fail("Password must be at least 8 characters.", undefined, 400);

    const db = getDb();
    if (!db) return fail("Database not configured", "check .env.local keys");

    // 1) profiles table se usi email ki row
    const { data: profile, error: pErr } = await db
      .from("profiles")
      .select("id, role")
      .ilike("email", email)
      .maybeSingle();

    if (pErr) return fail("Profile lookup failed", pErr.message);
    if (!profile) return fail("No account found for this email.", undefined, 404);
    if (String(profile.role).toLowerCase() !== "admin") {
      return fail("Password reset is only available for admin accounts.", undefined, 403);
    }

    // 2) Supabase Auth mein password (login isi se hota hai)
    const { error: aErr } = await db.auth.admin.updateUserById(profile.id, { password });
    if (aErr) return fail("Auth password update failed", aErr.message);

    // 3) profiles table ki usi row ke "password" column mein
    const { error: uErr } = await db.from("profiles").update({ password }).eq("id", profile.id);
    if (uErr) return fail("Profiles table update failed", uErr.message);

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("reset-password crash:", err);
    return fail("Server error", err?.message);
  }
}