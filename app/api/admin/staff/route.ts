import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth/require-admin";

const ALLOWED_ROLES = ["sweeper", "incharge"];

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .select("id, full_name, email, role, is_active, password, created_at")
    .in("role", ALLOWED_ROLES)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // kin staff ki password request pending hai
  const { data: pending } = await admin
    .from("password_requests")
    .select("staff_id")
    .eq("status", "pending");

  const pendingIds = new Set((pending ?? []).map((r) => r.staff_id));

  // page ko password "temp_password" ke naam se chahiye
  const staff = (data ?? []).map(({ password, ...rest }) => ({
    ...rest,
    temp_password: password,
    reset_requested: pendingIds.has(rest.id),
  }));

  return NextResponse.json({ staff });
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json().catch(() => null);
  const id = String(body?.id ?? "");
  if (!id) return NextResponse.json({ error: "id zaroori hai" }, { status: 400 });
  if (id === auth.adminId) {
    return NextResponse.json({ error: "Apna account yahan se change nahi ho sakta" }, { status: 400 });
  }

  const admin = createAdminClient();
  const updates: Record<string, unknown> = {};

  if (body.full_name !== undefined) {
    const name = String(body.full_name).trim();
    if (name.length < 3) {
      return NextResponse.json({ error: "Name kam az kam 3 characters" }, { status: 400 });
    }
    updates.full_name = name;
  }

  if (body.role !== undefined) {
    if (!ALLOWED_ROLES.includes(body.role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }
    updates.role = body.role;
  }

  if (body.is_active !== undefined) {
    updates.is_active = Boolean(body.is_active);
    // disable karne par login bhi band
    const { error } = await admin.auth.admin.updateUserById(id, {
      ban_duration: body.is_active ? "none" : "876000h",
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  let passwordChanged = false;
  if (body.password !== undefined) {
    if (String(body.password).length < 8) {
      return NextResponse.json({ error: "Password kam az kam 8 characters" }, { status: 400 });
    }
    const { error } = await admin.auth.admin.updateUserById(id, { password: body.password });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    updates.password = body.password;
    passwordChanged = true;
  }

  if (Object.keys(updates).length > 0) {
    const { error } = await admin.from("profiles").update(updates).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // password reset ho gaya to pending request band (done) kar dein
  if (passwordChanged) {
    await admin
      .from("password_requests")
      .update({ status: "done" })
      .eq("staff_id", id)
      .eq("status", "pending");
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json().catch(() => null);
  const id = String(body?.id ?? "");
  if (!id) return NextResponse.json({ error: "id zaroori hai" }, { status: 400 });
  if (id === auth.adminId) {
    return NextResponse.json({ error: "Aap apna account delete nahi kar sakti" }, { status: 400 });
  }

  const admin = createAdminClient();

  // sirf staff delete ho sakay, admin nahi
  const { data: target } = await admin.from("profiles").select("role").eq("id", id).single();
  if (!target || !ALLOWED_ROLES.includes(target.role)) {
    return NextResponse.json({ error: "Sirf staff accounts delete ho sakte hain" }, { status: 400 });
  }

  // 1. Supabase Auth se delete
  const { error: authError } = await admin.auth.admin.deleteUser(id);
  if (authError && !/not found/i.test(authError.message)) {
    return NextResponse.json({ error: authError.message }, { status: 400 });
  }

  // 2. profiles se delete (password_requests bhi cascade se khud delete ho jati hain)
  const { error: profileError } = await admin.from("profiles").delete().eq("id", id);
  if (profileError) {
    return NextResponse.json({ error: profileError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}