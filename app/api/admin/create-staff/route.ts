import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth/require-admin";

const ALLOWED_ROLES = ["sweeper", "incharge"];

export async function POST(req: Request) {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await req.json().catch(() => null);
    const full_name = String(body?.full_name ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    const role = body?.role;

    if (!full_name || !email || password.length < 8 || !ALLOWED_ROLES.includes(role)) {
      return NextResponse.json(
        { error: "Name, email, role aur 8+ characters ka password zaroori hai" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name },
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message ?? "Staff account create nahi hua" },
        { status: 400 }
      );
    }

    const { error: profileError } = await admin.from("profiles").upsert({
      id: data.user.id,
      full_name,
      email,
      role,
      is_active: true,
      password,
    });

    if (profileError) {
      await admin.auth.admin.deleteUser(data.user.id);
      return NextResponse.json({ error: `profiles: ${profileError.message}` }, { status: 500 });
    }

    return NextResponse.json({ id: data.user.id }, { status: 201 });
  } catch (err) {
    console.error("create-staff error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown server error" },
      { status: 500 }
    );
  }
}