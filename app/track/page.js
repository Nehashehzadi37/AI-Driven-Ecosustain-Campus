'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { REPORT_STATUS } from '@/lib/reportStatus';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODE_RE = /^[A-Z0-9]{4,10}$/;

function fmt(value) {
  if (!value) return '';
  return new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
}

export default function TrackPage() {
  const [idInput, setIdInput] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function lookup(input) {
    const raw = String(input || '').trim();
    const isUuid = UUID_RE.test(raw);
    const code = raw.toUpperCase();
    if (!isUuid && !CODE_RE.test(code)) {
      setError('Please enter a valid Report ID, for example K7P2MX.');
      setReport(null);
      return;
    }
    setError('');
    setLoading(true);
    try {
      // 1) Chhoti ID (ya UUID) se asli id nikalo
      const q = isUuid ? `id=${encodeURIComponent(raw)}` : `code=${encodeURIComponent(code)}`;
      const r1 = await fetch(`/api/reports/resolve?${q}`, { cache: 'no-store' });
      const d1 = await r1.json().catch(() => ({}));
      if (!r1.ok) throw new Error(d1.error || 'Could not find this report.');

      // 2) Purani route se status lo
      const r2 = await fetch(`/api/reports/${d1.id}`, { cache: 'no-store' });
      const d2 = await r2.json().catch(() => ({}));
      if (!r2.ok) throw new Error(d2.error || 'Could not load the report.');

      setReport({ ...d2, shortCode: d1.shortCode });
    } catch (err) {
      setReport(null);
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  // Email ke link (/track?id=...) se aaye to foran status dikhao
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id');
    if (id) {
      setIdInput(id);
      lookup(id);
    }
  }, []);

  const info = report ? REPORT_STATUS[report.status] || REPORT_STATUS.pending : null;

  return (
    <div className="trk-root">
      <main className="trk-main">
        <div className="trk-card">
          <h1 className="trk-title">Track your report</h1>

          <form
            className="trk-form"
            onSubmit={(e) => {
              e.preventDefault();
              lookup(idInput);
            }}
          >
            <label htmlFor="rid" className="trk-label">Report ID</label>
            <input
              id="rid"
              className="trk-input"
              placeholder="Enter your Report ID (e.g. K7P2MX)"
              value={idInput}
              onChange={(e) => setIdInput(e.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
            />
            <button type="submit" className="trk-btn" disabled={loading || !idInput.trim()}>
              {loading ? 'Checking…' : 'Check status'}
            </button>
          </form>

          {error && <p className="trk-error" role="alert">{error}</p>}

          {report && info && (
            <div className="trk-result" role="status" aria-live="polite">
              <span className="trk-badge" style={{ background: info.bg, color: info.color }}>{info.label}</span>
              <p className="trk-msg">{info.message}</p>
              <dl className="trk-dl">
                <dt>Report ID</dt><dd>{report.shortCode || String(report.id).slice(0, 8)}</dd>
                <dt>Area</dt><dd>{report.area}</dd>
                <dt>Submitted</dt><dd>{fmt(report.submittedAt)}</dd>
                {report.reviewedAt && (<><dt>Reviewed</dt><dd>{fmt(report.reviewedAt)}</dd></>)}
              </dl>
            </div>
          )}

          <Link href="/" className="trk-home">Back to home</Link>
        </div>
      </main>

      <style jsx global>{`
        .trk-root, .trk-root * { box-sizing: border-box; }
        .trk-root { min-height: 100vh; background: #faf7ee; color: #0b2418; font-family: 'Instrument Sans', system-ui, -apple-system, 'Segoe UI', sans-serif; }
        .trk-main { display: flex; justify-content: center; padding: 28px 16px 40px; }
        .trk-card { width: 100%; max-width: 460px; padding: 26px 22px; background: #fdfcf8; border: 1px solid #e3e0d2; border-radius: 28px; box-shadow: 0 20px 50px rgba(10, 66, 40, 0.1); display: flex; flex-direction: column; gap: 16px; }
        .trk-title { margin: 0; font-family: 'Fraunces', Georgia, serif; font-size: 28px; line-height: 1.15; }
        .trk-form { display: flex; flex-direction: column; gap: 10px; }
        .trk-label { font-size: 14px; font-weight: 700; }
        .trk-input { width: 100%; height: 46px; padding: 0 14px; font: inherit; font-size: 15px; color: #0b2418; background: #fff; border: 1.5px solid #8f998a; border-radius: 16px; }
        .trk-input:focus { outline: 3px solid #b7e33a; outline-offset: 1px; border-color: #0a4228; }
        .trk-btn { height: 48px; border: 0; border-radius: 24px; background: #0a4228; color: #fff; font: inherit; font-size: 16px; font-weight: 700; cursor: pointer; }
        .trk-btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .trk-error { margin: 0; font-size: 14px; font-weight: 600; color: #b3261e; }
        .trk-result { display: flex; flex-direction: column; gap: 12px; padding: 16px; background: #fff; border: 1.5px solid #dcd9c8; border-radius: 20px; }
        .trk-badge { align-self: flex-start; padding: 8px 16px; border-radius: 999px; font-size: 15px; font-weight: 700; }
        .trk-msg { margin: 0; font-size: 15px; line-height: 1.55; }
        .trk-dl { display: grid; grid-template-columns: auto 1fr; gap: 6px 14px; margin: 0; font-size: 14px; }
        .trk-dl dt { font-weight: 700; }
        .trk-dl dd { margin: 0; }
        .trk-home { align-self: center; font-size: 14px; font-weight: 700; color: #0a4228; }
      `}</style>
    </div>
  );
}