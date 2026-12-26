import nodemailer from 'nodemailer';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

// Port 587 (STARTTLS), wahi Gmail setup jo OTP mein chal raha hai
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  requireTLS: true,
  connectionTimeout: 15000,
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

const MESSAGES = {
  pending: {
    icon: '🌱',
    subject: 'Thank you for your report',
    label: '⏳ Pending review',
    text: 'Thank you for submitting your report 💚 We truly appreciate your effort in helping keep our campus clean. Your report is currently pending and our team will review it soon.',
  },
  duplicate: {
    icon: '👯',
    subject: 'Report marked as duplicate',
    label: '🔁 Duplicate detected',
    text: 'This issue was already reported by someone else, so your report was marked as a duplicate. Thank you for helping 🙏',
  },
  accepted: {
    icon: '✅',
    subject: 'Report accepted',
    label: '🎉 Accepted',
    text: 'Great news! Your report was accepted. Our team will take action soon 🧹',
  },
  rejected: {
    icon: '❌',
    subject: 'Report rejected',
    label: '🚫 Rejected',
    text: 'Sorry, your report could not be accepted after review. Thank you for trying to help 💚',
  },
};


// Istemal: await sendStatusEmail(email, report, status)
// report mein kam az kam { id, short_code, area } hona chahiye
export async function sendStatusEmail(to, report, status) {
  const m = MESSAGES[status];
  if (!m || !to) return { skipped: true };

  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    throw new Error('GMAIL_USER or GMAIL_APP_PASSWORD missing in env.');
  }

  // Chhoti ID (short_code) dikhao; na ho to purane tareeqe se UUID ke 8 characters
  const displayId = report.short_code || String(report.id).slice(0, 8);
  const link = `${SITE}/track?id=${encodeURIComponent(report.short_code || report.id)}`;

  await transporter.sendMail({
    from: `"EcoSustain Campus" <${process.env.GMAIL_USER}>`,
    to,
    subject: `${m.subject} (ID ${displayId})`,
    text: `${m.text}\n\nReport ID: ${displayId}\nStatus: ${m.label}\nTrack your report: ${link}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px">
        <h2 style="color:#0a4228;margin:0 0 12px">EcoSustain Campus</h2>
        <p style="font-size:15px;line-height:1.5">${m.text}</p>
        <p style="font-size:14px;line-height:1.7">
          <b>Report ID:</b> <span style="letter-spacing:0.08em;font-weight:700;color:#0a4228">${displayId}</span><br/>
          ${report.area ? `<b>Area:</b> ${report.area}<br/>` : ''}
          <b>Status:</b> ${m.label}
        </p>
        <p>
          <a href="${link}" style="display:inline-block;background:#0a4228;color:#fff;padding:12px 20px;border-radius:24px;text-decoration:none;font-weight:700">Track your report</a>
        </p>
        <p style="color:#4d5b52;font-size:13px">You received this email because you asked to track this report.</p>
      </div>`,
  });

  return { sent: true };
}