import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const confirmPassword = String(body.confirmPassword ?? "");

  if (!name || !email || !password || !confirmPassword) {
    return NextResponse.json({ error: "All fields are required" }, { status: 400 });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email" }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters" },
      { status: 400 }
    );
  }
  if (password !== confirmPassword) {
    return NextResponse.json({ error: "Passwords do not match" }, { status: 400 });
  }

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  // Sirf ek admin allowed hai
  const { count, error: countError } = await admin
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin");

  if (countError) {
    return NextResponse.json(
      { error: "Could not verify admin status" },
      { status: 500 }
    );
  }
  if ((count ?? 0) > 0) {
    return NextResponse.json({ error: "Admin already exists" }, { status: 409 });
  }

  // Same email dobara register na ho
  const { data: existing } = await admin
    .from("profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle();
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }

  const { data, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });

  if (createError || !data.user) {
    return NextResponse.json(
      { error: createError?.message ?? "Could not create account" },
      { status: 400 }
    );
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: data.user.id,
    full_name: name,
    email,
    role: "admin",
    password, // profiles table ke "password" column mein save
  });

  if (profileError) {
    // Auth user wapas delete karein taake adhoora account na rahe
    await admin.auth.admin.deleteUser(data.user.id);

    // 23505 = unique violation (dusra admin usi waqt register ho gaya)
    if (profileError.code === "23505") {
      return NextResponse.json({ error: "Admin already exists" }, { status: 409 });
    }
    return NextResponse.json(
      { error: "Could not save profile", details: profileError.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true }, { status: 201 });
}