import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import styles from './page.module.css';

const navLinks = [
  { label: 'Home', href: '#home' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Who It Serves', href: '#roles' },
  { label: 'Track Report', href: '/track' },
];

const actions = [
  {
    name: 'Staff Login',
    desc: 'For sweepers, storage in-charges and supervisors',
    href: '/login',
    icon: '🔐',
  },
  {
    name: 'Admin Registration',
    desc: 'Create the campus waste supervisor account',
    href: '/register',
    icon: '🛡️',
  },
  {
    name: 'Report Waste (QR demo)',
    desc: 'Scan, capture a live photo and report instantly',
    href: '/report',
    icon: '📸',
  },
];

const highlights = [
  { value: 'QR-based', label: 'Waste reporting' },
  { value: 'AI-powered', label: 'Duplicate detection' },
  { value: 'Batch-level', label: 'Measured weighing' },
  { value: 'EPA WARM', label: 'Impact estimation' },
];

const steps = [
  {
    title: 'Report',
    text: 'Scan a QR code and submit a live photo with automatic location and timestamp.',
  },
  {
    title: 'Verify',
    text: 'The admin reviews each report while AI flags possible duplicates.',
  },
  {
    title: 'Collect',
    text: 'A sweeper is assigned, collects the waste and updates the task status.',
  },
  {
    title: 'Weigh & Batch',
    text: 'Waste is categorised, weighed and grouped into batches at the storage area.',
  },
  {
    title: 'Impact',
    text: 'The handling outcome is recorded and the environmental impact is estimated.',
  },
];

const features = [
  {
    icon: '♻️',
    title: 'Waste-to-Impact Passport',
    text: 'End-to-end traceability from the first report to collection, batch and final outcome.',
  },
  {
    icon: '🧠',
    title: 'AI Duplicate Detection',
    text: 'Image hashing identifies repeated reports of the same waste so teams work only once.',
  },
  {
    icon: '📍',
    title: 'Hotspot Prediction',
    text: 'Historical report data reveals the areas where waste builds up again and again.',
  },
  {
    icon: '📷',
    title: 'Verified Evidence',
    text: 'Every report carries a live photo, location and timestamp for reliable verification.',
  },
  {
    icon: '🌍',
    title: 'Environmental Impact',
    text: 'Estimated greenhouse gas impact and landfill diversion based on EPA WARM factors.',
  },
  {
    icon: '📊',
    title: 'Admin Dashboard',
    text: 'Monitor reports, collections, batches and analytics from one centralised dashboard.',
  },
];

const roles = [
  {
    icon: '🎓',
    title: 'Campus Users',
    text: 'Report waste through a QR scan without logging in, and track the status by email.',
  },
  {
    icon: '🧹',
    title: 'Sweepers',
    text: 'View assigned tasks, collect waste and keep a clear collection history.',
  },
  {
    icon: '🏭',
    title: 'Storage In-Charge',
    text: 'Manage the waste storage area, record measured weights and prepare batches.',
  },
  {
    icon: '🛡️',
    title: 'Waste Supervisor (Admin)',
    text: 'Verify reports, assign sweepers, manage staff accounts and review analytics.',
  },
];

const footerExplore = [
  { label: 'Home', href: '#home' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Who It Serves', href: '#roles' },
];

const footerAccess = [
  { label: 'Staff Login', href: '/login' },
  { label: 'Admin Registration', href: '/register' },
  { label: 'Report Waste', href: '/report' },
  { label: 'Track a Report', href: '/track' },
];

const footerTech = ['Next.js', 'Supabase', 'Cloudinary', 'OpenStreetMap', 'Python & scikit-learn'];

// Deterministic values (no Math.random) so server and client always match
const leaves = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 47) % 100,
  size: 16 + ((i * 7) % 22),
  duration: 12 + ((i * 5) % 10),
  delay: -((i * 3) % 18),
  drift: (i % 2 === 0 ? 1 : -1) * (30 + ((i * 13) % 70)),
  tone: i % 3,
}));

/* Logo that is always a perfect circle, whatever the shape of logo.png */
function LogoCircle({ size, priority = false }: { size: number; priority?: boolean }) {
  return (
    <span className={styles.logoCircle} style={{ width: size, height: size }}>
      <Image
        src="/logo.png"
        alt="AI-Driven EcoSustain logo"
        fill
        sizes={`${size}px`}
        className={styles.logoImg}
        priority={priority}
      />
    </span>
  );
}

/* Hero illustration: a person lifting waste and dropping it into a dustbin */
function HeroIllustration() {
  return (
    <svg
      className={styles.heroArt}
      viewBox="0 0 400 400"
      role="img"
      aria-label="A student picking up waste and dropping it into a dustbin"
    >
      {/* background */}
      <circle cx="200" cy="205" r="170" fill="#dff0e3" />
      <circle
        cx="200"
        cy="205"
        r="170"
        fill="none"
        stroke="#7bb58a"
        strokeWidth="2"
        strokeDasharray="6 8"
        opacity="0.6"
      />
      <ellipse cx="200" cy="348" rx="150" ry="14" fill="#0a4228" opacity="0.15" />

      {/* plant */}
      <g>
        <path d="M60 330 Q40 290 62 262 Q80 290 60 330Z" fill="#3f9a63" />
        <path d="M60 330 Q85 300 100 280 Q96 312 60 330Z" fill="#2f7d4f" />
      </g>

      {/* litter on the ground */}
      <rect
        x="95"
        y="334"
        width="16"
        height="10"
        rx="3"
        fill="#c98b3d"
        transform="rotate(-12 103 339)"
      />
      <circle cx="235" cy="342" r="5" fill="#7bb58a" />

      {/* dustbin */}
      <path
        d="M268 252 L352 252 L342 338 Q341 346 333 346 L287 346 Q279 346 278 338 Z"
        fill="#2f7d4f"
      />
      <path d="M268 252 L352 252 L350 268 L270 268 Z" fill="#0a4228" opacity="0.35" />
      <text x="310" y="316" textAnchor="middle" fontSize="38" fill="#fff">
        ♻
      </text>
      <g transform="rotate(-32 264 246)">
        <rect x="262" y="236" width="98" height="13" rx="6.5" fill="#0a4228" />
        <rect x="298" y="228" width="26" height="9" rx="4.5" fill="#0a4228" />
      </g>

      {/* person: legs */}
      <rect x="118" y="268" width="17" height="68" rx="8" fill="#28483a" />
      <rect x="140" y="268" width="17" height="68" rx="8" fill="#28483a" />
      <ellipse cx="124" cy="339" rx="15" ry="7" fill="#0b2418" />
      <ellipse cx="152" cy="339" rx="15" ry="7" fill="#0b2418" />

      {/* torso */}
      <path
        d="M104 196 Q104 184 118 184 L146 184 Q160 184 160 196 L162 272 L102 272 Z"
        fill="#0a4228"
      />
      <path d="M118 184 L131 202 L146 184Z" fill="#faf7ee" />
      <circle cx="131" cy="236" r="9" fill="#7bb58a" opacity="0.9" />
      <text x="131" y="241" textAnchor="middle" fontSize="12" fill="#0a4228">
        ♻
      </text>

      {/* hanging arm */}
      <path d="M108 200 L94 250" stroke="#0a4228" strokeWidth="17" strokeLinecap="round" />
      <circle cx="93" cy="256" r="9" fill="#f2c9a0" />

      {/* raised arm */}
      <path d="M156 202 L206 184" stroke="#0a4228" strokeWidth="17" strokeLinecap="round" />
      <circle cx="214" cy="181" r="9" fill="#f2c9a0" />

      {/* head */}
      <rect x="123" y="168" width="16" height="20" rx="6" fill="#f2c9a0" />
      <circle cx="131" cy="150" r="26" fill="#f2c9a0" />
      <path
        d="M105 148 Q106 120 133 122 Q158 122 157 148 Q146 134 130 136 Q114 136 105 148Z"
        fill="#2b1a10"
      />
      <circle cx="122" cy="152" r="2.6" fill="#0b2418" />
      <circle cx="141" cy="152" r="2.6" fill="#0b2418" />
      <path
        d="M123 162 Q131 169 140 162"
        stroke="#0b2418"
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
      />

      {/* falling waste (animated) */}
      <g className={styles.wasteDrop}>
        <path d="M206 166 Q202 148 214 144 Q228 148 224 166 Q215 172 206 166Z" fill="#6b5a3a" />
        <path d="M210 146 L214 138 L219 146Z" fill="#6b5a3a" />
        <path
          d="M209 158 Q215 154 221 158"
          stroke="#faf7ee"
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
        />
      </g>

      {/* sparkles */}
      <g fill="#3f9a63" className={styles.sparkle}>
        <path d="M330 190 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4Z" />
        <path d="M70 200 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3Z" />
      </g>
    </svg>
  );
}

export default function Home() {
  return (
    <div className={styles.page} id="home">
      {/* Falling leaves background */}
      <div className={styles.leaves} aria-hidden="true">
        {leaves.map((l, i) => (
          <span
            key={i}
            className={`${styles.leaf} ${styles[`tone${l.tone}`]}`}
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

      {/* Navigation bar */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="#home" className={styles.brand}>
            <LogoCircle size={44} priority />
            <span className={styles.brandName}>
              EcoSustain <span className={styles.brandAccent}>Campus</span>
            </span>
          </Link>

          <input type="checkbox" id="menu-toggle" className={styles.menuToggle} />
          <label htmlFor="menu-toggle" className={styles.burger} aria-label="Toggle menu">
            <span />
            <span />
            <span />
          </label>

          <nav className={styles.links} aria-label="Main navigation">
            {navLinks.map((n) => (
              <Link key={n.label} href={n.href} className={styles.navLink}>
                {n.label}
              </Link>
            ))}
            <Link href="/login" className={styles.navCta}>
              Staff Login
            </Link>
          </nav>
        </div>
      </header>

      <main className={styles.main}>
        {/* Hero */}
        <section className={styles.hero}>
          <div className={styles.heroText}>
            <span className={styles.badge}>AI-Driven · Traceable · Sustainable</span>
            <h1 className={styles.title}>
              Smarter waste management for a{' '}
              <span className={styles.accent}>greener campus</span>
            </h1>
            <p className={styles.subtitle}>
              EcoSustain Campus connects waste reporting, verification, collection, measured
              weighing and environmental impact tracking in one centralised platform.
            </p>
            <div className={styles.heroButtons}>
              <Link href="/report" className={styles.btnPrimary}>
                Report Waste
              </Link>
              <Link href="#how-it-works" className={styles.btnGhost}>
                See How It Works
              </Link>
            </div>
          </div>

          <div className={styles.heroLogoWrap}>
            <div className={styles.heroLogoGlow} />
            <HeroIllustration />
          </div>
        </section>

        {/* Highlights */}
        <section className={styles.highlights}>
          {highlights.map((h) => (
            <div key={h.label} className={styles.highlightItem}>
              <strong>{h.value}</strong>
              <span>{h.label}</span>
            </div>
          ))}
        </section>

        {/* Access cards */}
        <section className={styles.actions} aria-label="Get started">
          {actions.map((a) => (
            <Link key={a.href} href={a.href} className={styles.actionCard}>
              <span className={styles.actionIcon}>{a.icon}</span>
              <span className={styles.actionText}>
                <strong>{a.name}</strong>
                <small>{a.desc}</small>
              </span>
              <span className={styles.arrow}>→</span>
            </Link>
          ))}
        </section>

        {/* How it works */}
        <section className={styles.section} id="how-it-works">
          <span className={styles.eyebrow}>Workflow</span>
          <h2 className={styles.sectionTitle}>How EcoSustain Campus works</h2>
          <p className={styles.sectionSub}>
            Five connected stages take every piece of waste from a simple report to a recorded
            environmental outcome.
          </p>
          <div className={styles.stepGrid}>
            {steps.map((s, i) => (
              <article key={s.title} className={styles.stepCard}>
                <span className={styles.stepNum}>{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className={styles.section} id="features">
          <span className={styles.eyebrow}>Features</span>
          <h2 className={styles.sectionTitle}>Everything you need to manage campus waste</h2>
          <p className={styles.sectionSub}>
            From AI-assisted validation to impact analytics, every feature supports clear,
            data-driven sustainability decisions.
          </p>
          <div className={styles.featureGrid}>
            {features.map((f) => (
              <article key={f.title} className={styles.featureCard}>
                <span className={styles.featureIcon}>{f.icon}</span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Roles */}
        <section className={styles.section} id="roles">
          <span className={styles.eyebrow}>Who It Serves</span>
          <h2 className={styles.sectionTitle}>Built for every role on campus</h2>
          <p className={styles.sectionSub}>
            Each user gets a focused experience designed around their part of the waste lifecycle.
          </p>
          <div className={styles.roleGrid}>
            {roles.map((r) => (
              <article key={r.title} className={styles.roleCard}>
                <span className={styles.roleIcon}>{r.icon}</span>
                <h3>{r.title}</h3>
                <p>{r.text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Call to action */}
        <section className={styles.cta}>
          <div>
            <h2>See waste on campus? Report it in seconds.</h2>
            <p>Scan the QR code, take a photo and let EcoSustain handle the rest.</p>
          </div>
          <Link href="/report" className={styles.ctaButton}>
            Report Waste Now
          </Link>
        </section>
      </main>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <div className={styles.footerLogoRow}>
              <LogoCircle size={48} />
              <span className={styles.footerBrandName}>AI-Driven EcoSustain Campus</span>
            </div>
            <p>
              An AI-driven platform for organised, traceable and sustainable campus waste
              management.
            </p>
          </div>

          <div className={styles.footerCol}>
            <h4>Explore</h4>
            <ul>
              {footerExplore.map((l) => (
                <li key={l.label}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.footerCol}>
            <h4>Access</h4>
            <ul>
              {footerAccess.map((l) => (
                <li key={l.label}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.footerCol}>
            <h4>Built With</h4>
            <ul>
              {footerTech.map((t) => (
                <li key={t}>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className={styles.footerBottom}>
          <span>© {new Date().getFullYear()} EcoSustain Campus. All rights reserved.</span>
          <span>Smart · Traceable · Sustainable</span>
        </div>
      </footer>
    </div>
  );
}