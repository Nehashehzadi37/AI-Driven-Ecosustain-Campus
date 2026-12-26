import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// Admin ke API calls ko check karta hai.
// 1) Login ki session cookie (dashboard ke browser calls)
// 2) Warna Authorization: Bearer <login token>
// profiles table: id (auth user id), role ('admin'), is_active
export async function requireAdmin(req) {
  let user = null;

  // ---- 1) Cookie session ----
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(list) {
            try {
              list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
            } catch {
              /* token refresh cookie set na ho sake to bhi check chalta rahe */
            }
          },
        },
      }
    );
    // getUser() Supabase server se token verify karta hai
    const { data } = await supabase.auth.getUser();
    if (data && data.user) user = data.user;
  } catch {
    /* cookie na mile to Bearer try hoga */
  }

  // ---- 2) Bearer token ----
  if (!user && req) {
    const header = req.headers.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (token) {
      const { data, error } = await supabaseAdmin.auth.getUser(token);
      if (!error && data && data.user) user = data.user;
    }
  }

  if (!user) return { ok: false, status: 401, error: 'Please log in as admin.' };

  // ---- Asal role database se ----
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile || !profile.is_active || String(profile.role).toLowerCase() !== 'admin') {
    return { ok: false, status: 403, error: 'Only admin can do this.' };
  }
  return { ok: true, user };
}