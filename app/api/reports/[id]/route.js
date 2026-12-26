import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { statusLabel } from '@/lib/reportStatus';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req, { params }) {
  const { id } = await params;
  if (!UUID_RE.test(String(id))) {
    return NextResponse.json({ error: 'Report not found.' }, { status: 404 });
  }

  // tracker_email kabhi wapas nahi bheji jati
  const { data, error } = await supabaseAdmin
    .from('reports')
    .select('id, area, status, server_time, reviewed_at')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error('Track report error:', error);
    return NextResponse.json({ error: 'Could not load the report.' }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: 'Report not found.' }, { status: 404 });

  return NextResponse.json({
    id: data.id,
    area: data.area,
    status: data.status,
    statusLabel: statusLabel(data.status),
    submittedAt: data.server_time,
    reviewedAt: data.reviewed_at,
    isDuplicate: data.status === 'duplicate',
  });
}