import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { requireAdmin } from '@/lib/requireAdmin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  // head:true = rows nahi aati, sirf ginti aati hai
  const { count, error } = await supabaseAdmin
    .from('reports')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending');

  if (error) {
    console.error('Pending count error:', error);
    return NextResponse.json({ error: 'Could not load the count.' }, { status: 500 });
  }
  return NextResponse.json({ pending: count ?? 0 });
}