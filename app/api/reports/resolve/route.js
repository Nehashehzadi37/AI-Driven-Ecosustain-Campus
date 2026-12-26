import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export const runtime = 'nodejs';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODE_RE = /^[A-Z0-9]{4,10}$/;

// Chhoti ID (ya UUID) se asli report id aur short code wapas deta hai
export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const code = String(searchParams.get('code') || '').trim().toUpperCase();
  const id = String(searchParams.get('id') || '').trim();

  let query = supabaseAdmin.from('reports').select('id, short_code');
  if (code && CODE_RE.test(code)) {
    query = query.eq('short_code', code);
  } else if (id && UUID_RE.test(id)) {
    query = query.eq('id', id);
  } else {
    return NextResponse.json({ error: 'Invalid Report ID.' }, { status: 400 });
  }

  const { data, error } = await query.maybeSingle();
  if (error) {
    console.error('[resolve] error:', error);
    return NextResponse.json({ error: 'Could not look up the report.' }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'No report found with this ID.' }, { status: 404 });
  }
  return NextResponse.json({ id: data.id, shortCode: data.short_code });
}