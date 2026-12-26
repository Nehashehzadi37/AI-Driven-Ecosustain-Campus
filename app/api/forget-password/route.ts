import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Hamesha yahi message jayega, chahe email maujood ho ya na ho,
// taake koi email daal kar accounts ka pata na laga sake
const SAME_REPLY = {
  message: "Agar ye admin email hamare system mein hai to reset link bhej diya gaya hai.",
};

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const email = String(body?.email ?? "").trim().toLowerCase();

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
    }

    const admin = createAdminClient();

    // sirf admin account ke liye link jayegi, staff ke liye kuch nahi hoga
    const { data: profile } = await admin
      .from("profiles")
      .select("id, role, is_active")
      .eq("email", email)
      .eq("role", "admin")
      .maybeSingle();

    if (profile && profile.is_active !== false) {
      const supabase = await createClient();
      const origin = new URL(req.url).origin;
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/api/callback`,
      });
      if (error) console.error("admin reset email error:", error.message);
    }

    return NextResponse.json(SAME_REPLY);
  } catch (err) {
    console.error("forgot-password error:", err);
    return NextResponse.json({ error: "Server error. Please try again." }, { status: 500 });
  }
}