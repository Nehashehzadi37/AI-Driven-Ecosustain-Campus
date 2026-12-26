'use client';

// Path: app/login/page.js
// 3 roles login karte hain: Admin, Sweeper, Waste In-Charge.
// Registration sirf Admin ke liye hai. Sweeper/In-Charge ke accounts Admin banata hai.
// Screens: Sign in, Forgot (email), OTP verify, New password, Done.
// Forgot password (sirf Admin) 2FA flow:
//   1) Email dalo  -> POST /api/auth/forgot/send-otp   (OTP email par jata hai)
//   2) OTP dalo    -> POST /api/auth/forgot/verify-otp (resetToken milta hai)
//   3) Naya password + resetToken -> POST /api/auth/reset-password

import { useState, useEffect } from 'react';
import Link from 'next/link';
import '../auth-layout.css';

// Login backend (/api/auth/login) on hai.
const USE_LOGIN_BACKEND = true;
const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

const ROLES = [
  { id: 'admin', label: 'Admin' },
  { id: 'sweeper', label: 'Sweeper' },
  { id: 'incharge', label: 'In-Charge' },
];

const ROLE_INFO = {
  admin: {
    badge: 'Admin console',
    lead: 'Access the EcoSustain control room to manage collection, sorting and sustainability reports.',
    button: 'Sign in to console',
    home: '/dashboard',
  },
  sweeper: {
    badge: 'Sweeper portal',
    lead: 'Sign in to see your assigned waste collection tasks and update their status.',
    button: 'Sign in as sweeper',
    home: '/sweeper',
  },
  incharge: {
    badge: 'Waste storage portal',
    lead: 'Sign in to manage waste storage, weighing and batches.',
    button: 'Sign in as in-charge',
    home: '/incharge',
  },
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const validEmail = (v) => /^\S+@\S+\.\S+$/.test(v);

// ---------- GIRTE HUE PATTE (home page jaisa) ----------
// Math.random nahi: server aur client par hamesha same values aati hain
const LEAVES = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 47) % 100,
  size: 16 + ((i * 7) % 22),
  duration: 12 + ((i * 5) % 10),
  delay: -((i * 3) % 18),
  drift: (i % 2 === 0 ? 1 : -1) * (30 + ((i * 13) % 70)),
  tone: i % 3,
}));

// ---------- FOOTER (home page jaisa) ----------
// Explore ke links '/#...' hain taake login page se home ke sections khulen
const FOOTER_EXPLORE = [
  { label: 'Home', href: '/' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Features', href: '/#features' },
  { label: 'Who It Serves', href: '/#roles' },
];
const FOOTER_ACCESS = [
  { label: 'Staff Login', href: '/login' },
  { label: 'Admin Registration', href: '/register' },
  { label: 'Report Waste', href: '/report' },
  { label: 'Track a Report', href: '/track' },
];
const FOOTER_TECH = ['Next.js', 'Supabase', 'Cloudinary', 'OpenStreetMap', 'Python & scikit-learn'];

// API helper: JSON bhejta hai, error aaye to message ke saath throw karta hai.
async function postJSON(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let data = {};
  try { data = JSON.parse(text); } catch {}
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}: ${text.slice(0, 120)}`);
  }
  return data;
}

function EmailField({ value, onChange }) {
  return (
    <div className="eco-field">
      <label htmlFor="email" className="eco-label">Work email</label>
      <div className="eco-input-wrap">
        <svg className="eco-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4D5B52" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </svg>
        <input
          id="email"
          type="email"
          autoComplete="username"
          placeholder="name@ecosustain.org"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="eco-input"
        />
      </div>
    </div>
  );
}

function PasswordField({ id, label, value, onChange, autoComplete, placeholder, show, onToggle, extra }) {
  return (
    <div className="eco-field">
      {extra ? (
        <div className="eco-label-row">
          <label htmlFor={id} className="eco-label">{label}</label>
          {extra}
        </div>
      ) : (
        <label htmlFor={id} className="eco-label">{label}</label>
      )}
      <div className="eco-input-wrap">
        <svg className="eco-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4D5B52" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
        <input
          id={id}
          type={show ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="eco-input eco-input-pw"
        />
        <button type="button" className="eco-eye" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={onToggle}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4D5B52" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            {show && <path d="M4 4l16 16" />}
          </svg>
        </button>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const [view, setView] = useState('signin'); // signin | forgot | otp | newpass | done
  const [role, setRole] = useState('admin'); // admin | sweeper | incharge
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const roleInfo = ROLE_INFO[role];

  // Resend cooldown: har second 1 kam hota hai
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

   function go(next) {   //Screen badalta hai, error/info saaf karta hai, password chhupa deta hai
    setError('');
    setInfo('');
    setShowPassword(false);
    setView(next);
  }

  function pickRole(next) {   //tab badalta ha 
    setRole(next);
    setError('');
  }

  // Forgot flow ka saara data saaf karo
  function resetForgotState() {
    setOtp('');
    setResetToken('');
    setNewPassword('');
    setConfirm('');
    setCooldown(0);
  }

  // ---------- 1) Sign in ----------
  async function handleSignIn(e) {
    e.preventDefault();
    setError('');
    if (!validEmail(email)) return setError('Please enter a valid work email.');
    if (password.length < 8) return setError('Password must be at least 8 characters.');

    setLoading(true);
    try {
      if (!USE_LOGIN_BACKEND) {
        await wait(600);
        window.location.href = roleInfo.home;
        return;
      }
      const data = await postJSON('/api/auth/login', { email, password, role });
      const home = ROLE_INFO[data.role]?.home || roleInfo.home;
      window.location.href = home;
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  // ---------- 2) Forgot: email dalo, OTP bhejo ----------
  // Resend button bhi yehi function use karta hai.
  async function sendOtp() {
    setError('');
    setInfo('');
    if (!validEmail(email)) return setError('Please enter a valid work email.');

    setLoading(true);
    try {
      await postJSON('/api/auth/forgot/send-otp', { email });
      setOtp('');
      setCooldown(RESEND_SECONDS);
      setInfo('If this email is registered, a code has been sent.');
      setShowPassword(false);
      setView('otp');
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleSendOtp(e) {
    e.preventDefault();
    sendOtp();
  }

  async function handleResend() {
    if (cooldown > 0 || loading) return;
    await sendOtp();
  }

  // ---------- 3) OTP verify ----------
  async function handleVerifyOtp(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    if (otp.length !== OTP_LENGTH) return setError(`Enter the ${OTP_LENGTH}-digit code.`);

    setLoading(true);
    try {
      const data = await postJSON('/api/auth/forgot/verify-otp', { email, otp });
      if (!data.resetToken) throw new Error('Verification failed. Please try again.');
      setResetToken(data.resetToken);
      go('newpass');
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  // ---------- 4) Naya password (resetToken ke saath) ----------
  async function handleReset(e) {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) return setError('Password must be at least 8 characters.');
    if (newPassword !== confirm) return setError('Passwords do not match.');

    setLoading(true);
    try {
      await postJSON('/api/auth/reset-password', {
        email,
        resetToken,
        password: newPassword,
      });
      resetForgotState();
      setPassword('');
      setView('done');
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="eco-root">
      {/* ---------- Girte hue patte (background) ---------- */}
      <div className="eco-leaves" aria-hidden="true">
        {LEAVES.map((l, i) => (
          <span
            key={i}
            className={`eco-leaf eco-tone${l.tone}`}
            style={{
              '--left': `${l.left}%`,
              '--size': `${l.size}px`,
              '--dur': `${l.duration}s`,
              '--delay': `${l.delay}s`,
              '--drift': `${l.drift}px`,
            }}
          />
        ))}
      </div>

      {/* ---------- Top header: logo + title ---------- */}
      <header className="eco-header">
        <img className="eco-logo" src="/logo.png" width="52" height="52" alt="EcoSustain Campus logo" />
        <div className="eco-brand">
          <span className="eco-brand-top">AI-Driven</span>
          <span className="eco-brand-name">EcoSustain Campus</span>
        </div>
      </header>

    <main className="eco-page">
      {/* ---------- Left: door + boy animation ---------- */}
      <section className="eco-scene">
        <svg viewBox="0 0 560 420" role="img" aria-label="A person walking into an open green door" className="eco-svg">
          <rect x="10" y="392" width="540" height="10" rx="5" fill="#E6EAD5" />
          <path d="M40 392C32 330 62 272 112 270 168 272 184 340 176 392Z" fill="#E6EAD5" />
          <path d="M84 300L150 392" stroke="#FDFCF8" strokeWidth="3" strokeLinecap="round" />
          <path d="M232 392V190a70 70 0 0 1 140 0V392Z" fill="#E6EAD5" />
          <path d="M395 392C392 350 415 322 445 324 485 326 505 360 500 392Z" fill="#E6EAD5" />
          <path d="M430 392L470 340" stroke="#FDFCF8" strokeWidth="3" strokeLinecap="round" />

          {/* Door ke peeche ki roshni */}
          <path d="M190 392V217a55 55 0 0 1 110 0V392Z" fill="#F4F7D0" />

          <g className="eco-door">
            <path d="M190 392V217a55 55 0 0 1 110 0V392Z" fill="#0A4228" />
            <rect x="205" y="215" width="80" height="80" rx="6" fill="#FDFCF8" />
            <path d="M231.7 215V295M258.3 215V295M205 241.7H285M205 268.3H285" stroke="#0A4228" strokeWidth="4" />
            <rect x="276" y="305" width="7" height="24" rx="3.5" fill="#B7E33A" />
          </g>

          <g className="eco-boy">
            <path d="M432 300H442L440 392H428Z M460 300H470L474 392H462Z" fill="#0B2418" />
            <path d="M428 240H476L482 300H424Z" fill="#0A4228" />
            <path d="M430 250L414 292" stroke="#E8AFA0" strokeWidth="7" strokeLinecap="round" />
            <circle cx="452" cy="212" r="14" fill="#0B2418" />
            <circle cx="449" cy="216" r="11" fill="#E8AFA0" />
          </g>
        </svg>
      </section>

      {/* ---------- Right: login card ---------- */}
      <section className="eco-panel">
        <div className="eco-card">

          {/* ===== Screen 1: Sign in ===== */}
          {view === 'signin' && (
            <>
              <div className="eco-roles" role="tablist" aria-label="Select your role">
                {ROLES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    role="tab"
                    aria-selected={role === r.id}
                    className={`eco-role${role === r.id ? ' eco-role-on' : ''}`}
                    onClick={() => pickRole(r.id)}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <span className="eco-badge">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0A4228" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
                {roleInfo.badge}
              </span>
              <h1 className="eco-title">Sign in</h1>
              <p className="eco-lead">{roleInfo.lead}</p>

              <form onSubmit={handleSignIn} noValidate className="eco-form">
                <EmailField value={email} onChange={setEmail} />
                <PasswordField
                  id="password"
                  label="Password"
                  value={password}
                  onChange={setPassword}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  show={showPassword}
                  onToggle={() => setShowPassword((v) => !v)}
                  extra={
                    role === 'admin' ? (
                      <button type="button" className="eco-forgot" onClick={() => go('forgot')}>
                        Forgot password?
                      </button>
                    ) : null
                  }
                />
                <p className="eco-error" role="alert" aria-live="polite">{error}</p>
                <button type="submit" className="eco-submit" disabled={loading}>
                  {loading ? 'Signing in…' : roleInfo.button}
                </button>
              </form>

              {role === 'admin' ? (
                <p className="eco-switch">
                  New admin? <Link href="/register">Admin Registration</Link>
                </p>
              ) : (
                <p className="eco-switch">
                  Your account is created by the admin. Contact the admin if you cannot sign in.
                </p>
              )}
            </>
          )}

          {/* ===== Screen 2: Forgot password (Admin): sirf email ===== */}
          {view === 'forgot' && (
            <>
              <button type="button" className="eco-back" onClick={() => { resetForgotState(); go('signin'); }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0A4228" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
                Back to sign in
              </button>
              <span className="eco-badge">Admin account recovery</span>
              <h1 className="eco-title">Forgot password</h1>
              <p className="eco-lead">Enter your admin email. We will send a {OTP_LENGTH}-digit verification code to it.</p>

              <form onSubmit={handleSendOtp} noValidate className="eco-form">
                <EmailField value={email} onChange={setEmail} />
                <p className="eco-error" role="alert" aria-live="polite">{error}</p>
                <button type="submit" className="eco-submit" disabled={loading}>
                  {loading ? 'Sending…' : 'Send OTP'}
                </button>
              </form>
            </>
          )}

          {/* ===== Screen 3: OTP verify ===== */}
          {view === 'otp' && (
            <>
              <button type="button" className="eco-back" onClick={() => { resetForgotState(); go('forgot'); }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0A4228" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
                Change email
              </button>
              <span className="eco-badge">Verification</span>
              <h1 className="eco-title">Enter code</h1>
              <p className="eco-lead">
                We sent a {OTP_LENGTH}-digit code to <span className="eco-strong">{email}</span>. It expires in 10 minutes.
              </p>

              <form onSubmit={handleVerifyOtp} noValidate className="eco-form">
                <div className="eco-field">
                  <label htmlFor="otp" className="eco-label">Verification code</label>
                  <input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={OTP_LENGTH}
                    placeholder="------"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, OTP_LENGTH))}
                    className="eco-input eco-otp"
                  />
                </div>
                <p className="eco-info" role="status" aria-live="polite">{info}</p>
                <p className="eco-error" role="alert" aria-live="polite">{error}</p>
                <button type="submit" className="eco-submit" disabled={loading}>
                  {loading ? 'Verifying…' : 'Verify code'}
                </button>
              </form>

              <p className="eco-switch">
                Did not get the code?{' '}
                <button
                  type="button"
                  className="eco-forgot"
                  onClick={handleResend}
                  disabled={cooldown > 0 || loading}
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                </button>
              </p>
            </>
          )}

          {/* ===== Screen 4: Naya password ===== */}
          {view === 'newpass' && (
            <>
              <span className="eco-badge">Email verified</span>
              <h1 className="eco-title">New password</h1>
              <p className="eco-lead">Choose a new password for your admin account.</p>

              <form onSubmit={handleReset} noValidate className="eco-form">
                <PasswordField
                  id="new-password"
                  label="New password"
                  value={newPassword}
                  onChange={setNewPassword}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  show={showPassword}
                  onToggle={() => setShowPassword((v) => !v)}
                />
                <PasswordField
                  id="confirm-password"
                  label="Confirm password"
                  value={confirm}
                  onChange={setConfirm}
                  autoComplete="new-password"
                  placeholder="Type it again"
                  show={showPassword}
                  onToggle={() => setShowPassword((v) => !v)}
                />
                <p className="eco-error" role="alert" aria-live="polite">{error}</p>
                <button type="submit" className="eco-submit" disabled={loading}>
                  {loading ? 'Saving…' : 'Reset password'}
                </button>
              </form>
            </>
          )}

          {/* ===== Screen 5: Done ===== */}
          {view === 'done' && (
            <div className="eco-form" role="status" aria-live="polite">
              <div className="eco-mail-ic">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#0A4228" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </div>
              <h1 className="eco-title">Password updated</h1>
              <p className="eco-lead" style={{ margin: 0 }}>Your password has been changed. You can now sign in with your new password.</p>
              <button type="button" className="eco-submit" onClick={() => go('signin')}>Back to sign in</button>
            </div>
          )}

        </div>
      </section>

      {/* ---------- Saari styling yahin hai (styled-jsx, Next.js mein built-in) ---------- */}
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@600;700&family=Instrument+Sans:wght@400;500;600;700&display=swap');

        html, body { margin: 0; padding: 0; }
        .eco-page, .eco-page *, .eco-footer, .eco-footer * { box-sizing: border-box; }

        .eco-root {
          position: relative; overflow-x: hidden;
          min-height: 100vh; display: flex; flex-direction: column;
          background: #faf7ee; color: #0b2418;
          font-family: 'Instrument Sans', system-ui, -apple-system, 'Segoe UI', sans-serif;
        }
        .eco-page { flex: 1; display: flex; flex-wrap: wrap; align-items: center; }

        /* ---------- Girte hue patte ---------- */
        .eco-leaves { position: fixed; inset: 0; pointer-events: none; z-index: 0; overflow: hidden; }
        .eco-leaf { position: absolute; top: 0; left: var(--left); width: var(--size); height: var(--size); border-radius: 0 100% 0 100%;
          opacity: 0; animation: eco-fall var(--dur) linear var(--delay) infinite; will-change: transform; }
        .eco-leaf::after { content: ''; position: absolute; top: 50%; left: 8%; width: 84%; height: 1px; background: rgba(255, 255, 255, 0.35); transform: rotate(-45deg); }
        .eco-tone0 { background: #0a4228; }
        .eco-tone1 { background: #2f7d4f; }
        .eco-tone2 { background: #7bb58a; }
        @keyframes eco-fall {
          0%   { transform: translate3d(0, -10vh, 0) rotate(0deg); opacity: 0; }
          10%  { opacity: 0.7; }
          50%  { transform: translate3d(var(--drift), 50vh, 0) rotate(180deg); }
          90%  { opacity: 0.7; }
          100% { transform: translate3d(calc(var(--drift) * -0.5), 110vh, 0) rotate(360deg); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) { .eco-leaf { animation: none; opacity: 0.4; } }

        /* Header, main aur footer patton ke upar rahen */
        .eco-header, .eco-page, .eco-footer { position: relative; z-index: 1; }

        .eco-header { display: flex; align-items: center; gap: 14px; padding: 14px 28px; border-bottom: 1px solid #e3e0d2; }
        .eco-logo { flex-shrink: 0; display: block; width: 52px; height: 52px; object-fit: contain; border-radius: 12px; }
        .eco-brand { display: flex; flex-direction: column; gap: 4px; }
        .eco-brand-top { align-self: flex-start; padding: 3px 10px; background: #e3ead3; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: #0a4228; }
        .eco-brand-name { font-family: 'Fraunces', Georgia, serif; font-size: 24px; font-weight: 700; line-height: 1.1; }
        .eco-scene { flex: 1 1 420px; padding: 24px; display: flex; justify-content: center; }
        .eco-panel { flex: 1 1 420px; padding: 20px; display: flex; justify-content: center; }
        .eco-svg { width: 100%; max-width: 420px; height: auto; }

        /* Animation: poora loop 9s ka hai. Speed badalni ho to sirf 9s change karein. */
        .eco-door { transform-box: fill-box; transform-origin: left center; animation: eco-door 9s ease-in-out infinite; }
        .eco-boy { animation: eco-boy 9s ease-in-out infinite; }
        @keyframes eco-door {
          0%, 28% { transform: scaleX(1); }
          40%, 62% { transform: scaleX(0.2); }
          74%, 100% { transform: scaleX(1); }
        }
        @keyframes eco-boy {
          0% { opacity: 0; transform: translateX(0); }
          4% { opacity: 1; transform: translateX(0); }
          30%, 44% { opacity: 1; transform: translateX(-110px); }
          58%, 100% { opacity: 0; transform: translateX(-190px); }
        }
        @media (prefers-reduced-motion: reduce) { .eco-door, .eco-boy { animation: none; } }

        .eco-card {
          width: 100%; max-width: 430px; padding: 32px 30px;
          background: #fdfcf8; border: 1px solid #e3e0d2; border-radius: 30px;
          box-shadow: 0 24px 60px rgba(10, 66, 40, 0.1);
          display: flex; flex-direction: column; gap: 18px;
        }
        .eco-badge {
          align-self: flex-start; display: flex; align-items: center; gap: 8px;
          padding: 8px 16px; background: #e3ead3; border-radius: 999px; font-size: 14px; font-weight: 700;
        }
        .eco-title { margin: 0; font-family: 'Fraunces', Georgia, serif; font-size: 32px; line-height: 1.1; }
        .eco-lead { margin: -8px 0 0; font-size: 15px; line-height: 1.55; color: #4d5b52; }

        .eco-form { display: flex; flex-direction: column; gap: 16px; }
        .eco-field { display: flex; flex-direction: column; gap: 8px; }
        .eco-label { font-size: 15px; font-weight: 600; }
        .eco-label-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
        .eco-forgot { font-size: 14px; font-weight: 700; color: #0a4228; text-decoration: none; }
        .eco-forgot:hover { text-decoration: underline; }

        .eco-input-wrap { position: relative; display: flex; align-items: center; }
        .eco-icon { position: absolute; left: 15px; pointer-events: none; }
        .eco-input {
          width: 100%; height: 46px; padding: 0 14px 0 44px; font: inherit; font-size: 15px; color: #0b2418;
          background: #fff; border: 1.5px solid #8f998a; border-radius: 23px;
        }
        .eco-input-pw { padding-right: 56px; }
        .eco-input:focus { outline: 3px solid #b7e33a; outline-offset: 1px; border-color: #0a4228; }
        .eco-eye {
          position: absolute; right: 4px; width: 44px; height: 44px; border: 0; border-radius: 22px;
          background: transparent; display: flex; align-items: center; justify-content: center; cursor: pointer;
        }
        .eco-eye:focus-visible, .eco-submit:focus-visible { outline: 3px solid #b7e33a; outline-offset: 2px; }

        .eco-error { margin: -8px 0 0; min-height: 20px; font-size: 14px; font-weight: 600; color: #b3261e; }

        .eco-submit {
          height: 48px; width: 100%; border: 0; border-radius: 24px; background: #0a4228; color: #fff;
          font: inherit; font-size: 16px; font-weight: 700; cursor: pointer; transition: background 0.2s ease;
        }
        .eco-submit:hover:not(:disabled) { background: #0d5632; }
        .eco-submit:disabled { opacity: 0.7; cursor: not-allowed; }

        @media (max-width: 760px) {
          .eco-scene { padding: 16px 16px 0; }
          .eco-scene .eco-svg { max-width: 300px; }
          .eco-card { padding: 24px 20px; border-radius: 24px; }
          .eco-title { font-size: 28px; }
          .eco-header { padding: 14px 20px; gap: 12px; }
          .eco-logo { width: 44px; height: 44px; }
          .eco-brand-name { font-size: 21px; }
        }

        .eco-forgot { background: none; border: 0; padding: 0; font: inherit; font-size: 14px; font-weight: 700; color: #0a4228; cursor: pointer; }
        .eco-forgot:hover:not(:disabled), .eco-back:hover { text-decoration: underline; }
        .eco-forgot:disabled { color: #4d5b52; cursor: not-allowed; text-decoration: none; }
        .eco-forgot:focus-visible, .eco-back:focus-visible, .eco-ghost:focus-visible { outline: 3px solid #b7e33a; outline-offset: 2px; }
        .eco-back { display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; background: none; border: 0; padding: 0; font: inherit; font-size: 14px; font-weight: 700; color: #0a4228; cursor: pointer; }
        .eco-mail-ic { width: 56px; height: 56px; border-radius: 50%; background: #e3ead3; display: flex; align-items: center; justify-content: center; }
        .eco-actions { display: flex; flex-direction: column; gap: 10px; }
        .eco-ghost { height: 46px; width: 100%; border: 1.5px solid #8f998a; border-radius: 23px; background: transparent; color: #0b2418; font: inherit; font-size: 15px; font-weight: 700; cursor: pointer; }
        .eco-ghost:hover:not(:disabled) { background: #f1efe3; }
        .eco-ghost:disabled { opacity: 0.5; cursor: not-allowed; }
        .eco-note { margin: 0; font-size: 13px; line-height: 1.5; color: #4d5b52; }
        .eco-strong { font-weight: 700; word-break: break-all; color: #0b2418; }

        .eco-switch { margin: 0; text-align: center; font-size: 14px; line-height: 1.5; color: #4d5b52; }
        .eco-switch a { font-weight: 700; color: #0a4228; text-decoration: none; }
        .eco-switch a:hover { text-decoration: underline; }
        .eco-switch a:focus-visible { outline: 3px solid #b7e33a; outline-offset: 2px; border-radius: 4px; }

        /* OTP input: bara, center, spaced digits */
        .eco-otp { padding: 0 14px; text-align: center; font-size: 24px; font-weight: 700; letter-spacing: 0.5em; text-indent: 0.5em; height: 54px; }
        .eco-otp::placeholder { color: #b5bdb3; font-weight: 400; }
        .eco-info { margin: -8px 0 0; font-size: 14px; font-weight: 600; color: #0a4228; }
        .eco-info:empty { display: none; }

        /* Role tabs: Admin / Sweeper / In-Charge */
        .eco-roles { display: flex; gap: 4px; padding: 4px; background: #e3ead3; border-radius: 999px; }
        .eco-role {
          flex: 1; height: 38px; border: 0; border-radius: 999px; background: transparent;
          font: inherit; font-size: 14px; font-weight: 700; color: #4d5b52; cursor: pointer;
          transition: background 0.2s ease, color 0.2s ease;
        }
        .eco-role:hover { color: #0a4228; }
        .eco-role-on, .eco-role-on:hover { background: #0a4228; color: #fff; }
        .eco-role:focus-visible { outline: 3px solid #b7e33a; outline-offset: 2px; }

        /* ---------- Footer ---------- */
        .eco-footer { color: rgba(255, 255, 255, 0.8); background: #0b2418; }
        .eco-footer-inner { width: 100%; max-width: 1160px; margin: 0 auto; padding: 56px 24px 36px; display: grid; grid-template-columns: 1.6fr 1fr 1fr 1fr; gap: 36px; }
        .eco-footer-logo-row { display: flex; align-items: center; gap: 12px; }
        .eco-footer-logo { width: 48px; height: 48px; flex-shrink: 0; object-fit: cover; border-radius: 50%; background: #fff; box-shadow: 0 2px 8px rgba(10, 66, 40, 0.2); }
        .eco-footer-brand-name { font-size: 19px; font-weight: 800; color: #fff; }
        .eco-footer-brand p { max-width: 320px; margin: 16px 0 0; font-size: 14px; line-height: 1.7; }
        .eco-footer-col h4 { margin: 0 0 16px; font-size: 14px; letter-spacing: 0.08em; text-transform: uppercase; color: #7bb58a; }
        .eco-footer-col ul { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
        .eco-footer-col a, .eco-footer-col span { font-size: 14px; color: rgba(255, 255, 255, 0.75); text-decoration: none; transition: color 0.2s ease; }
        .eco-footer-col a:hover { color: #fff; }
        .eco-footer-col a:focus-visible { outline: 3px solid #b7e33a; outline-offset: 2px; }
        .eco-footer-bottom { width: 100%; max-width: 1160px; margin: 0 auto; padding: 20px 24px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; font-size: 13px; color: rgba(255, 255, 255, 0.6); border-top: 1px solid rgba(255, 255, 255, 0.12); }
        @media (max-width: 860px) {
          .eco-footer-inner { grid-template-columns: 1fr 1fr; }
          .eco-footer-brand { grid-column: 1 / -1; }
        }
        @media (max-width: 520px) {
          .eco-footer-inner { grid-template-columns: 1fr; }
        }
      `}</style>
    </main>

      {/* ---------- Footer (home page jaisa) ---------- */}
      <footer className="eco-footer">
        <div className="eco-footer-inner">
          <div className="eco-footer-brand">
            <div className="eco-footer-logo-row">
              <img className="eco-footer-logo" src="/logo.png" width="48" height="48" alt="EcoSustain Campus logo" />
              <span className="eco-footer-brand-name">AI-Driven EcoSustain Campus</span>
            </div>
            <p>An AI-driven platform for organised, traceable and sustainable campus waste management.</p>
          </div>

          <div className="eco-footer-col">
            <h4>Explore</h4>
            <ul>
              {FOOTER_EXPLORE.map((l) => (
                <li key={l.label}><Link href={l.href}>{l.label}</Link></li>
              ))}
            </ul>
          </div>

          <div className="eco-footer-col">
            <h4>Access</h4>
            <ul>
              {FOOTER_ACCESS.map((l) => (
                <li key={l.label}><Link href={l.href}>{l.label}</Link></li>
              ))}
            </ul>
          </div>

          <div className="eco-footer-col">
            <h4>Built With</h4>
            <ul>
              {FOOTER_TECH.map((t) => (
                <li key={t}><span>{t}</span></li>
              ))}
            </ul>
          </div>
        </div>

        <div className="eco-footer-bottom">
          <span>© {new Date().getFullYear()} EcoSustain Campus. All rights reserved.</span>
          <span>Smart · Traceable · Sustainable</span>
        </div>
      </footer>
    </div>
  );
}