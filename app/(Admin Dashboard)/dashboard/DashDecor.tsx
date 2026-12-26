import type { CSSProperties } from 'react';
import Link from 'next/link';
import './dash-decor.css';

// Girte hue patte (home page jaisa). Math.random nahi: server aur client par same values aati hain.
const LEAVES = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 47) % 100,
  size: 16 + ((i * 7) % 22),
  duration: 12 + ((i * 5) % 10),
  delay: -((i * 3) % 18),
  drift: (i % 2 === 0 ? 1 : -1) * (30 + ((i * 13) % 70)),
  tone: i % 3,
}));

// Footer (home page jaisa). Explore ke links '/#...' hain taake home ke sections khulen.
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

// Har dashboard page ke aakhir mein sirf <DashDecor /> laga dein.
export default function DashDecor() {
  return (
    <>
      <div className="dash-leaves" aria-hidden="true">
        {LEAVES.map((l, i) => (
          <span
            key={i}
            className={`dash-leaf dash-tone${l.tone}`}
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

      <footer className="dash-footer">
        <div className="dash-footer-inner">
          <div className="dash-footer-brand">
            <div className="dash-footer-logo-row">
              <img className="dash-footer-logo" src="/logo.png" width="48" height="48" alt="EcoSustain Campus logo" />
              <span className="dash-footer-brand-name">AI-Driven EcoSustain Campus</span>
            </div>
            <p>An AI-driven platform for organised, traceable and sustainable campus waste management.</p>
          </div>

          <div className="dash-footer-col">
            <h4>Explore</h4>
            <ul>
              {FOOTER_EXPLORE.map((l) => (
                <li key={l.label}><Link href={l.href}>{l.label}</Link></li>
              ))}
            </ul>
          </div>

          <div className="dash-footer-col">
            <h4>Access</h4>
            <ul>
              {FOOTER_ACCESS.map((l) => (
                <li key={l.label}><Link href={l.href}>{l.label}</Link></li>
              ))}
            </ul>
          </div>

          <div className="dash-footer-col">
            <h4>Built With</h4>
            <ul>
              {FOOTER_TECH.map((t) => (
                <li key={t}><span>{t}</span></li>
              ))}
            </ul>
          </div>
        </div>

        <div className="dash-footer-bottom">
          <span>© {new Date().getFullYear()} EcoSustain Campus. All rights reserved.</span>
          <span>Smart · Traceable · Sustainable</span>
        </div>
      </footer>
    </>
  );
}