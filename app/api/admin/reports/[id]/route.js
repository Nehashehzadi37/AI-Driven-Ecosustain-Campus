import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { requireAdmin } from '@/lib/requireAdmin';
import { STATUS_KEYS } from '@/lib/reportStatus';
import { sendStatusEmail } from '@/lib/mailer';

export const runtime = 'nodejs';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(req, { params }) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const status = String(body.status || '');

  if (!UUID_RE.test(String(id))) {
    return NextResponse.json({ error: 'Invalid report.' }, { status: 400 });
  }
  if (!STATUS_KEYS.includes(status)) {
    return NextResponse.json({ error: 'Invalid status.' }, { status: 400 });
  }

  const { data: before, error: readErr } = await supabaseAdmin
    .from('reports')
    .select('id, area, status, server_time, tracker_email')
    .eq('id', id)
    .maybeSingle();

  if (readErr) {
    console.error('Report read error:', readErr);
    return NextResponse.json({ error: 'Could not load the report.' }, { status: 500 });
  }
  if (!before) return NextResponse.json({ error: 'Report not found.' }, { status: 404 });

  const { error: updErr } = await supabaseAdmin
    .from('reports')
    .update({
      status,
      reviewed_at: status === 'pending' ? null : new Date().toISOString(),
      reviewed_by: status === 'pending' ? null : auth.user.id,
    })
    .eq('id', id);

  if (updErr) {
    console.error('Status update error:', updErr);
    return NextResponse.json({ error: 'Could not update the status.' }, { status: 500 });
  }

  // null = email nahi bheji gayi, true = bhej di, false = bhejne mein masla
  let emailSent = null;
  if (before.tracker_email && before.status !== status && status !== 'pending') {
    try {
      const result = await sendStatusEmail({
        to: before.tracker_email,
        reportId: before.id,
        status,
        area: before.area,
      });
      emailSent = result.ok === true;
    } catch (mailErr) {
      console.error('Status email error:', mailErr);
      emailSent = false;
    }
  }

  return NextResponse.json({ ok: true, status, emailSent });
}