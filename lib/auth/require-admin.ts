import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

type AdminCheck =
  | { ok: true; adminId: string }
  | { ok: false; error: string; status: number };

export async function requireAdmin(): Promise<AdminCheck> {
  try {
    const supabase = await createClient();
    const {
      data: { user: current },
    } = await supabase.auth.getUser();

    if (!current) return { ok: false, error: "Login required", status: 401 };

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("role, is_active")
      .eq("id", current.id)
      .single();

    if (!profile || profile.role !== "admin" || profile.is_active === false) {
      return { ok: false, error: "Admin access required", status: 403 };
    }

    return { ok: true, adminId: current.id };
  } catch (err) {
    console.error("requireAdmin error:", err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Auth check failed",
      status: 500,
    };
  }
}