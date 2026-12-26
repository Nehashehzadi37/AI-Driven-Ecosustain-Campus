import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { requireAdmin } from '@/lib/requireAdmin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { data, error } = await supabaseAdmin
    .from('reports')
    .select('*')
    .order('server_time', { ascending: false });

  if (error) {
    console.error('Admin reports list error:', error);
    return NextResponse.json({ error: 'Could not load reports.' }, { status: 500 });
  }
  return NextResponse.json({ reports: data ?? [] });
}