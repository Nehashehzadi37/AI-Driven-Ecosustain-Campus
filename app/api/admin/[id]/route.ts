import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

const STAFF_ROLES = ["sweeper", "incharge"];

type RouteContext = { params: Promise<{ id: string }> };

// Requirement 5: account ki info update karo
export async function PATCH(request: Request, { params }: RouteContext) {
  const check = await requireAdmin();
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: check.status });
  }
  const admin = createAdminClient();

  const { id } = await params;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { data: target } = await admin
    .from("profiles")
    .select("id, role")
    .eq("id", id)
    .single();

  if (!target || !STAFF_ROLES.includes(target.role)) {
    return NextResponse.json({ error: "Staff account not found" }, { status: 404 });
  }

  const profileUpdates: Record<string, unknown> = {};
  const authUpdates: Record<string, unknown> = {};

  if (body.fullName !== undefined) {
    const fullName = String(body.fullName).trim();
    if (!fullName) {
      return NextResponse.json({ error: "Name cannot be empty" }, { status: 400 });
    }
    profileUpdates.full_name = fullName;
  }

  if (body.email !== undefined) {
    const email = String(body.email).trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: "Email cannot be empty" }, { status: 400 });
    }
    profileUpdates.email = email;
    authUpdates.email = email;
    authUpdates.email_confirm = true;
  }

  if (body.role !== undefined) {
    if (!STAFF_ROLES.includes(String(body.role))) {
      return NextResponse.json(
        { error: "Role must be sweeper or incharge" },
        { status: 400 }
      );
    }
    profileUpdates.role = body.role;
  }

  if (body.isActive !== undefined) {
    profileUpdates.is_active = Boolean(body.isActive);
  }

  if (body.password !== undefined && body.password !== "") {
    const password = String(body.password);
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters" },
        { status: 400 }
      );
    }
    authUpdates.password = password;
  }

  if (Object.keys(profileUpdates).length === 0 && Object.keys(authUpdates).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  if (Object.keys(authUpdates).length > 0) {
    const { error: authError } = await admin.auth.admin.updateUserById(id, authUpdates);
    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }
  }

  if (Object.keys(profileUpdates).length > 0) {
    const { error: dbError } = await admin
      .from("profiles")
      .update(profileUpdates)
      .eq("id", id);
    if (dbError) {
      return NextResponse.json({ error: dbError.message }, { status: 500 });
    }
  }

  return NextResponse.json({ success: true });
}

// Requirement 6: account delete karo
export async function DELETE(_request: Request, { params }: RouteContext) {
  const check = await requireAdmin();
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: check.status });
  }
  const admin = createAdminClient();

  const { id } = await params;

  const { data: target } = await admin
    .from("profiles")
    .select("id, role")
    .eq("id", id)
    .single();

  if (!target || !STAFF_ROLES.includes(target.role)) {
    return NextResponse.json({ error: "Staff account not found" }, { status: 404 });
  }

  const { error: authError } = await admin.auth.admin.deleteUser(id);
  if (authError) {
    return NextResponse.json({ error: authError.message }, { status: 500 });
  }

  // Agar profiles table auth.users se ON DELETE CASCADE se linked hai to yeh line zaroori nahi,
  // lekin safe side ke liye rakhi hai.
  await admin.from("profiles").delete().eq("id", id);

  return NextResponse.json({ success: true });
}