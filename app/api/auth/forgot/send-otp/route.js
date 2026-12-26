// Path: app/api/auth/forgot/send-otp/route.js
import { NextResponse } from 'next/server';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';

const ADMIN_TABLE = 'profiles';
const EMAIL_COLUMN = 'email';

const OTP_EXPIRY_MIN = 10;
const RESEND_COOLDOWN_SEC = 60;
const MAX_PER_HOUR = 3;

// Development mein saaf errors, production mein generic jawab
const IS_DEV = process.env.NODE_ENV !== 'production';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Port 587 (STARTTLS): 465 block hone par yeh aksar chal jata hai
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

function hashOtp(email, otp) {
  return crypto
    .createHmac('sha256', process.env.OTP_SECRET)
    .update(`${email}:${otp}`)
    .digest('hex');
}

const GENERIC = {
  ok: true,
  message: 'If this email is registered, a code has been sent.',
};

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    console.log('[send-otp] email entered:', email);

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid work email.' }, { status: 400 });
    }

    if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD || !process.env.OTP_SECRET) {
      console.error('[send-otp] Missing env: GMAIL_USER / GMAIL_APP_PASSWORD / OTP_SECRET');
      return NextResponse.json(
        { error: IS_DEV ? 'DEV: GMAIL_USER, GMAIL_APP_PASSWORD or OTP_SECRET missing in .env.local (restart server).' : 'Server error. Please try again.' },
        { status: 500 }
      );
    }

    // 1) Kya yeh email kisi active admin ki hai?
    const { data: admin, error: adminErr } = await supabase
      .from(ADMIN_TABLE)
      .select(`${EMAIL_COLUMN}, role, is_active`)
      .ilike(EMAIL_COLUMN, email)
      .maybeSingle();

    if (adminErr) {
      console.error('[send-otp] Admin lookup error:', adminErr.message);
      return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 });
    }

    if (!admin) {
      console.log('[send-otp] NOT FOUND in profiles');
      if (IS_DEV) {
        return NextResponse.json(
          { error: 'DEV: This email is not in the profiles table.' },
          { status: 404 }
        );
      }
      return NextResponse.json(GENERIC);
    }

    if (admin.role !== 'admin' || admin.is_active !== true) {
      console.log('[send-otp] FOUND but role/is_active wrong:', admin.role, admin.is_active);
      if (IS_DEV) {
        return NextResponse.json(
          { error: `DEV: Email found, but role="${admin.role}" and is_active=${admin.is_active}. Must be admin + true.` },
          { status: 403 }
        );
      }
      return NextResponse.json(GENERIC);
    }

    console.log('[send-otp] admin matched, sending OTP...');

    // 2) Rate limit: cooldown + ghante mein max requests
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data: recent } = await supabase
      .from('password_resets')
      .select('created_at')
      .eq('email', email)
      .gte('created_at', hourAgo)
      .order('created_at', { ascending: false });

    if (recent && recent.length > 0) {
      const secondsSinceLast = (Date.now() - new Date(recent[0].created_at).getTime()) / 1000;
      if (secondsSinceLast < RESEND_COOLDOWN_SEC) {
        const wait = Math.ceil(RESEND_COOLDOWN_SEC - secondsSinceLast);
        return NextResponse.json(
          { error: `Please wait ${wait}s before requesting another code.` },
          { status: 429 }
        );
      }
      if (recent.length >= MAX_PER_HOUR) {
        return NextResponse.json(
          { error: 'Too many requests. Please try again later.' },
          { status: 429 }
        );
      }
    }

    // 3) Purane unused OTPs band karo
    await supabase
      .from('password_resets')
      .update({ used: true })
      .eq('email', email)
      .eq('used', false);

    // 4) Naya OTP banao aur hash karke save karo
    const otp = String(crypto.randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MIN * 60 * 1000).toISOString();

    const { data: row, error: insErr } = await supabase
      .from('password_resets')
      .insert({ email, otp_hash: hashOtp(email, otp), expires_at: expiresAt })
      .select('id')
      .single();

    if (insErr) {
      console.error('[send-otp] Insert error:', insErr.message);
      return NextResponse.json(
        { error: IS_DEV ? `DEV: ${insErr.message}` : 'Server error. Please try again.' },
        { status: 500 }
      );
    }

    // 5) Email bhejo (Gmail SMTP)
    try {
      const info = await transporter.sendMail({
        from: `"EcoSustain Campus" <${process.env.GMAIL_USER}>`,
        to: email,
        subject: 'Your EcoSustain password reset code',
        text: `Your EcoSustain password reset code is ${otp}. It expires in ${OTP_EXPIRY_MIN} minutes.`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px">
            <h2 style="color:#0a4228;margin:0 0 12px">EcoSustain Campus</h2>
            <p>Use this code to reset your admin password:</p>
            <p style="font-size:34px;font-weight:700;letter-spacing:8px;margin:16px 0;color:#0b2418">${otp}</p>
            <p style="color:#4d5b52;font-size:14px">This code expires in ${OTP_EXPIRY_MIN} minutes. If you did not request it, ignore this email.</p>
          </div>`,
      });
      console.log('[send-otp] Gmail accepted:', info.messageId);
    } catch (mailErr) {
      console.error('[send-otp] Mail error FULL:', mailErr);
      await supabase.from('password_resets').delete().eq('id', row.id);
      const detail = [mailErr.code, mailErr.responseCode, mailErr.response, mailErr.message]
        .filter(Boolean)
        .join(' | ');
      return NextResponse.json(
        { error: IS_DEV ? `DEV Mail: ${detail || String(mailErr)}` : 'Could not send the email. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json(GENERIC);
  } catch (err) {
    console.error('[send-otp] error:', err);
    return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 });
  }
}