'use client';

import { useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import './register.css';
import '../auth-layout.css';

type TextFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: string;
};

type EmailFieldProps = {
  value: string;
  onChange: (value: string) => void;
};

type PasswordFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder: string;
  show: boolean;
  onToggle: () => void;
};

// ---------- Girte hue patte (home page jaisa) ----------
// Math.random nahi: server aur client par hamesha same values aati hain
const LEAVES = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 47) % 100,
  size: 16 + ((i * 7) % 22),
  duration: 12 + ((i * 5) % 10),
  delay: -((i * 3) % 18),
  drift: (i % 2 === 0 ? 1 : -1) * (30 + ((i * 13) % 70)),
  tone: i % 3,
}));

// ---------- Footer (home page jaisa) ----------
// Explore ke links '/#...' hain taake is page se home ke sections khulen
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

function TextField({ id, label, value, onChange, placeholder, autoComplete }: TextFieldProps) {
  return (
    <div className="eco-field">
      <label htmlFor={id} className="eco-label">{label}</label>
      <div className="eco-input-wrap">
        <svg className="eco-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4D5B52" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
        </svg>
        <input
          id={id}
          type="text"
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="eco-input"
        />
      </div>
    </div>
  );
}

function EmailField({ value, onChange }: EmailFieldProps) {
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
          placeholder="admin@ecosustain.org"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="eco-input"
        />
      </div>
    </div>
  );
}

function PasswordField({ id, label, value, onChange, autoComplete, placeholder, show, onToggle }: PasswordFieldProps) {
  return (
    <div className="eco-field">
      <label htmlFor={id} className="eco-label">{label}</label>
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

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    if (!fullName.trim() || !email.trim() || !password || !confirm) {
      setError('All fields are required');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fullName,
          email,
          password,
          confirmPassword: confirm,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Registration failed');
        setLoading(false);
        return;
      }

      router.push('/login');
    } catch {
      setError('Something went wrong. Please try again.');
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
            style={
              {
                '--left': `${l.left}%`,
                '--size': `${l.size}px`,
                '--dur': `${l.duration}s`,
                '--delay': `${l.delay}s`,
                '--drift': `${l.drift}px`,
              } as CSSProperties
            }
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

        {/* ---------- Right: registration card ---------- */}
        <section className="eco-panel">
          <div className="eco-card">
            <span className="eco-badge">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0A4228" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              Admin registration
            </span>
            <h1 className="eco-title">Create admin account</h1>
            <p className="eco-lead">Register as a Waste Supervisor to manage reports, collection and sustainability analytics.</p>

            <form onSubmit={handleRegister} noValidate className="eco-form">
              <TextField
                id="full-name"
                label="Full name"
                value={fullName}
                onChange={setFullName}
                placeholder="e.g. Ayesha Khan"
                autoComplete="name"
              />
              <EmailField value={email} onChange={setEmail} />
              <PasswordField
                id="password"
                label="Password"
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                placeholder="Password"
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
              {error && (
                <p role="alert" style={{ color: '#B3261E', fontSize: '14px', margin: '0 0 8px' }}>
                  {error}
                </p>
              )}
              <button type="submit" className="eco-submit" disabled={loading}>
                {loading ? 'Creating account…' : 'Create admin account'}
              </button>
            </form>

            <p className="eco-switch">
              Already have an account? <Link href="/login">Sign in</Link>
            </p>
          </div>
        </section>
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