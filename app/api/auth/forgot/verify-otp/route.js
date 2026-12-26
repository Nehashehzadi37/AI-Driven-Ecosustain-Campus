// Path: app/api/auth/forgot/verify-otp/route.js
import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

const MAX_ATTEMPTS = 5;
const TOKEN_EXPIRY_MIN = 10;

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

function hashOtp(email, otp) {
  return crypto
    .createHmac('sha256', process.env.OTP_SECRET)
    .update(`${email}:${otp}`)
    .digest('hex');
}

function safeEqual(a, b) {
  const A = Buffer.from(a);
  const B = Buffer.from(b);
  return A.length === B.length && crypto.timingSafeEqual(A, B);
}

const INVALID = { error: 'Invalid or expired code.' };

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    const otp = String(body.otp || '').trim();

    if (!/^\S+@\S+\.\S+$/.test(email) || !/^\d{6}$/.test(otp)) {
      return NextResponse.json(INVALID, { status: 400 });
    }

    // Is email ka sabse naya unused OTP
    const { data: row } = await supabase
      .from('password_resets')
      .select('*')
      .eq('email', email)
      .eq('used', false)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!row) return NextResponse.json(INVALID, { status: 400 });

    if (new Date(row.expires_at).getTime() < Date.now()) {
      return NextResponse.json(INVALID, { status: 400 });
    }

    if (row.attempts >= MAX_ATTEMPTS) {
      return NextResponse.json(
        { error: 'Too many wrong attempts. Please request a new code.' },
        { status: 429 }
      );
    }

    // OTP match karo
    if (!safeEqual(hashOtp(email, otp), row.otp_hash)) {
      await supabase
        .from('password_resets')
        .update({ attempts: row.attempts + 1 })
        .eq('id', row.id);
      const left = MAX_ATTEMPTS - (row.attempts + 1);
      return NextResponse.json(
        { error: left > 0 ? `Incorrect code. ${left} attempt(s) left.` : 'Too many wrong attempts. Please request a new code.' },
        { status: 400 }
      );
    }

    // Sahi OTP: reset token banao (OTP dobara use na ho sake, isliye expires_at abhi kar diya)
    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

    const { error: updErr } = await supabase
      .from('password_resets')
      .update({
        reset_token_hash: tokenHash,
        token_expires_at: new Date(Date.now() + TOKEN_EXPIRY_MIN * 60 * 1000).toISOString(),
        expires_at: new Date().toISOString(),
      })
      .eq('id', row.id);

    if (updErr) {
      console.error('Token save error:', updErr.message);
      return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 });
    }

    return NextResponse.json({ ok: true, resetToken });
  } catch (err) {
    console.error('verify-otp error:', err);
    return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 });
  }
}