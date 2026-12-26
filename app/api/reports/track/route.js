import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { sendStatusEmail } from '@/lib/mailer';

export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req) {
  const { reportId, email } = await req.json().catch(() => ({}));

  if (!reportId || !EMAIL_RE.test(email || '')) {
    return NextResponse.json({ error: 'Invalid data' }, { status: 400 });
  }

  const { data: report, error } = await supabaseAdmin
    .from('reports')
        .select('id, short_code, area, status, tracker_email')
    .eq('id', reportId)
    .maybeSingle();

  if (error) {
    console.error('[track] lookup error:', error);
    return NextResponse.json({ error: `Database error: ${error.message}` }, { status: 500 });
  }
  if (!report) {
    return NextResponse.json({ error: 'Report not found' }, { status: 404 });
  }
  if (report.tracker_email) {
    return NextResponse.json({ error: 'Already tracked' }, { status: 409 });
  }

  const cleanEmail = email.trim().toLowerCase();
  const status = report.status || 'pending';

  const { error: upErr } = await supabaseAdmin
    .from('reports')
    .update({ tracker_email: cleanEmail })
    .eq('id', reportId);

  if (upErr) {
    console.error('[track] save error:', upErr);
    return NextResponse.json({ error: `Save failed: ${upErr.message}` }, { status: 500 });
  }

  // Confirmation mail (fail ho to bhi email save rehti hai)
  try {
    await sendStatusEmail(cleanEmail, report, status);
  } catch (e) {
    console.error('[track] mail error:', e.message);
  }

  return NextResponse.json({ ok: true });
}