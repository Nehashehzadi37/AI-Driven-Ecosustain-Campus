import { Resend } from 'resend';

export type ReportStatus = 'pending' | 'duplicate' | 'accepted' | 'rejected';

type SendArgs = {
  to: string;
  reportId: string;
  status: string | null | undefined; // koi bhi status text: pending / duplicate_detected / accepted / rejected
  area?: string | null;
  adminNote?: string | null;
};

// Database mein status ka naam kuch bhi ho, yeh usay 4 standard statuses mein badal deta hai
export function normalizeStatus(raw?: string | null): ReportStatus {
  const s = String(raw ?? '').toLowerCase();
  if (s.includes('dup')) return 'duplicate';
  if (s.includes('accept') || s.includes('approv') || s.includes('verif')) return 'accepted';
  if (s.includes('reject') || s.includes('declin')) return 'rejected';
  return 'pending';
}

const COPY: Record<ReportStatus, { subject: string; heading: string; message: string }> = {
  pending: {
    subject: 'We received your waste report',
    heading: 'Your report is pending',
    message: 'Thank you for reporting. Our team has your report and will review it soon.',
  },
  duplicate: {
    subject: 'Your report was marked as a duplicate',
    heading: 'Duplicate detected',
    message:
      'Our system found that this waste was already reported. The earlier report is being handled, so no extra action is needed from you.',
  },
  accepted: {
    subject: 'Your waste report was accepted',
    heading: 'Report accepted',
    message: 'Your report was verified and accepted. A sweeper will be assigned to collect the waste.',
  },
  rejected: {
    subject: 'Your waste report was rejected',
    heading: 'Report rejected',
    message: 'After review, we could not accept this report. See the note below if the team left one.',
  },
};

const esc = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function buildHtml(status: ReportStatus, reportId: string, area?: string | null, adminNote?: string | null) {
  const c = COPY[status];
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const trackUrl = `${site}/track?id=${encodeURIComponent(reportId)}`;

  const active = { pending: 0, duplicate: 1, accepted: 2, rejected: 2 }[status];
  const steps = ['Pending', 'Duplicate check', status === 'rejected' ? 'Rejected' : 'Accepted'];

  const stepHtml = steps
    .map((label, i) => {
      const isActive = i === active;
      const isDone = i < active;
      const bad = isActive && status === 'rejected';
      const bg = bad ? '#b3261e' : isActive || isDone ? '#0a4228' : '#e3e0d2';
      const fg = isActive || isDone ? '#ffffff' : '#4d5b52';
      return `<td style="padding:0 4px;text-align:center;">
        <div style="background:${bg};color:${fg};border-radius:999px;padding:8px 6px;font-size:12px;font-weight:700;">${label}</div>
      </td>`;
    })
    .join('');

  const areaRow = area
    ? `<p style="margin:0 0 6px;font-size:14px;color:#4d5b52;">Area: <strong style="color:#0b2418;">${esc(area)}</strong></p>`
    : '';
  const noteRow = adminNote
    ? `<div style="margin:16px 0 0;padding:12px 14px;background:#f3f6e8;border:1px solid #cfd9b4;border-radius:12px;font-size:14px;color:#0b2418;">
         <strong>Note from the team:</strong><br/>${esc(adminNote)}
       </div>`
    : '';

  return `<!doctype html>
<html><body style="margin:0;padding:24px;background:#faf7ee;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e3e0d2;border-radius:20px;">
    <tr><td style="padding:22px 24px;background:#0a4228;border-radius:20px 20px 0 0;color:#ffffff;font-size:18px;font-weight:700;">EcoSustain Campus</td></tr>
    <tr><td style="padding:24px;">
      <h1 style="margin:0 0 10px;font-size:22px;color:#0b2418;">${c.heading}</h1>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3d5a48;">${c.message}</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 18px;"><tr>${stepHtml}</tr></table>
      <p style="margin:0 0 6px;font-size:14px;color:#4d5b52;">Report ID: <strong style="color:#0b2418;">${esc(reportId.slice(0, 8))}</strong></p>
      ${areaRow}
      ${noteRow}
      <p style="margin:22px 0 0;"><a href="${trackUrl}" style="display:inline-block;background:#0a4228;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 22px;border-radius:999px;">Track my report</a></p>
    </td></tr>
    <tr><td style="padding:14px 24px;font-size:12px;color:#7a8a7f;border-top:1px solid #eee;">You are getting this email because you asked to track a waste report on EcoSustain Campus.</td></tr>
  </table>
</body></html>`;
}

export async function sendStatusEmail({ to, reportId, status, area, adminNote }: SendArgs) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error('sendStatusEmail: RESEND_API_KEY is missing in .env.local');
    return { ok: false as const, error: 'RESEND_API_KEY missing' };
  }

  const s = normalizeStatus(status);
  const resend = new Resend(key);
  const from = process.env.MAIL_FROM || 'EcoSustain Campus <onboarding@resend.dev>';

  const { data, error } = await resend.emails.send({
    from,
    to,
    subject: `${COPY[s].subject} (#${reportId.slice(0, 8)})`,
    html: buildHtml(s, reportId, area, adminNote),
    text: `${COPY[s].heading}\n\n${COPY[s].message}\n\nReport ID: ${reportId.slice(0, 8)}${adminNote ? `\nNote: ${adminNote}` : ''}`,
  });

  if (error) {
    console.error('sendStatusEmail failed:', error);
    return { ok: false as const, error: error.message };
  }
  return { ok: true as const, id: data?.id };
}