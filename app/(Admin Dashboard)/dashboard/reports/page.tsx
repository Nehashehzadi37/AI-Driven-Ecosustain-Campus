'use client';

// Path: app/(Admin Dashboard)/dashboard/reports/page.tsx

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type Status = 'pending' | 'duplicate' | 'accepted' | 'rejected';

// Yeh fields public.reports table ke columns ke mutabiq hain
type Report = {
  id: string;
  bin_id: string | null;
  area: string;
  lat: number | null;
  lng: number | null;
  accuracy_m: number | null;
  location_source: string | null;
  photo_url: string | null;
  photo_public_id: string | null;
  note: string | null;
  client_time: string | null;
  server_time: string;
  status: Status;
  tracker_email: string | null;
};

// Backend ke URL alag hon to sirf yeh do lines badlein
const LIST_URL = '/api/admin/reports';
const updateUrl = (id: string) => `/api/admin/reports/${id}`;

const STATUS: Record<Status, { bg: string; color: string; label: string }> = {
  pending: { bg: '#fff4d6', color: '#8a5a00', label: 'Pending' },
  duplicate: { bg: '#ffe9d1', color: '#b45309', label: 'Duplicate detected' },
  accepted: { bg: '#e3f4e8', color: '#0a4228', label: 'Accepted' },
  rejected: { bg: '#fde7e5', color: '#b3261e', label: 'Rejected' },
};
const STATUS_KEYS = Object.keys(STATUS) as Status[];

const thumb = (url: string) =>
  url.includes('/upload/') ? url.replace('/upload/', '/upload/w_140,h_140,c_fill,q_auto,f_auto/') : url;

const fmt = (v?: string | null) =>
  v
    ? new Date(v).toLocaleString('en-GB', {
        timeZone: 'Asia/Karachi',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    : '';

// ---------- Design tokens (sirf styling) ----------
const C = {
  ink: '#16261d',
  muted: '#5b6a60',
  line: '#e7e4d6',
  lineSoft: '#f0eee4',
  head: '#f7f6ef',
  green: '#0a4228',
};

const th: React.CSSProperties = {
  padding: '12px 14px',
  fontWeight: 700,
  fontSize: 13,
  color: C.muted,
  whiteSpace: 'nowrap',
  textAlign: 'left',
  background: C.head,
  borderBottom: `1px solid ${C.line}`,
};
const td: React.CSSProperties = {
  padding: '14px',
  verticalAlign: 'middle',
  borderBottom: `1px solid ${C.lineSoft}`,
  color: C.ink,
};
const sub: React.CSSProperties = { color: C.muted, fontSize: 12.5, marginTop: 2 };

const STYLES = `
.rp-wrap{border:1px solid ${C.line};border-radius:14px;background:#fff;overflow:hidden}
.rp-scroll{overflow-x:auto}
.rp-table{border-collapse:separate;border-spacing:0;width:100%;font-size:14px;min-width:1100px;table-layout:auto}
.rp-table tbody tr{transition:background .15s}
.rp-table tbody tr:hover{background:#fafaf5}
.rp-table tbody tr.rp-dup{background:#fff7ea}
.rp-table tbody tr.rp-dup:hover{background:#fff1dc}
.rp-table tbody tr:last-child td{border-bottom:0}
.rp-table tbody tr.rp-dup td:first-child{box-shadow:inset 3px 0 0 #e08a1e}
.rp-select{padding:8px 10px;border-radius:8px;border:1px solid #d8d5c4;background:#fff;font-size:14px;color:${C.ink};cursor:pointer}
.rp-select:focus-visible,.rp-thumb:focus-visible,.rp-bell:focus-visible{outline:2px solid ${C.green};outline-offset:2px}
.rp-thumb img{transition:transform .15s}
.rp-thumb:hover img{transform:scale(1.04)}
.rp-link{color:${C.green};font-weight:600;text-decoration:none;border-bottom:1px solid rgba(10,66,40,.3)}
.rp-link:hover{border-bottom-color:${C.green}}
.rp-id{display:inline-block;padding:3px 8px;border-radius:6px;background:#f1efe4;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;font-weight:700;letter-spacing:.2px}
.rp-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-weight:700;font-size:12.5px;white-space:nowrap}
.rp-badge i{width:7px;height:7px;border-radius:50%;background:currentColor;display:inline-block}
.rp-update{display:flex;align-items:center;gap:8px}
.rp-filterbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.rp-chip{font-size:13px;color:${C.muted}}
@media (max-width:640px){.rp-wrap{border-radius:10px}}
`;

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Status>>({});
  const [filter, setFilter] = useState('');
  const [newCount, setNewCount] = useState(0);
  const [toast, setToast] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [zoom, setZoom] = useState('');
  const [soundReady, setSoundReady] = useState(false);
  const known = useRef<Set<string> | null>(null);
  const audioCtx = useRef<AudioContext | null>(null);
  const saving = useRef(false); // save chal raha ho to poll skip hoga

  // Beep (koi mp3 file nahi chahiye)
  const ring = useCallback(() => {
    try {
      if (!audioCtx.current) {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtx.current = new AC();
      }
      const ctx = audioCtx.current;
      ctx.resume();
      [0, 0.25, 0.5].forEach((delay) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + delay + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 0.2);
      });
    } catch {
      /* sound na chale to page chalta rahe */
    }
  }, []);

  // Browser sound tab chalata hai jab page par ek dafa click/key press ho
  useEffect(() => {
    const unlock = () => {
      try {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!audioCtx.current) audioCtx.current = new AC();
        audioCtx.current.resume();
        setSoundReady(true);
      } catch {
        /* ignore */
      }
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('click', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Tab title ma new count
  useEffect(() => {
    document.title = newCount > 0 ? `(${newCount}) Reports` : 'Reports';
  }, [newCount]);

  const load = useCallback(async () => {
    if (saving.current) return; // save ke dauran poll skip, taake session refresh na takraye
    try {
      const res = await fetch(LIST_URL, { cache: 'no-store' });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(
          res.status === 401
            ? 'Session expired. Please refresh the page or log in again.'
            : `Could not load reports (${res.status}): ${j.error || 'no message'}`
        );
        return;
      }
      const json = await res.json();
      const list: Report[] = Array.isArray(json) ? json : json.reports || [];
      setError('');

      if (known.current === null) {
        known.current = new Set(list.map((r) => r.id)); // pehli load par notification nahi
      } else {
        const fresh = list.filter((r) => !known.current!.has(r.id));
        if (fresh.length) {
          fresh.forEach((r) => known.current!.add(r.id));
          setNewCount((c) => c + fresh.length);
          setToast(`${fresh.length} new report(s): ${fresh[0].area}`);
          setTimeout(() => setToast(''), 5000);
          ring();
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('New waste report', { body: `${fresh[0].area} ${fresh[0].bin_id || ''}` });
          }
        }
      }
      setReports(list);
    } catch {
      setError('Network error. Check that the dev server is running.');
    } finally {
      setLoading(false);
    }
  }, [ring]);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
    load();
    const t = setInterval(load, 10000); // har 10 second
    return () => clearInterval(t);
  }, [load]);

  async function saveStatus(r: Report) {
    const status = drafts[r.id];
    if (!status || status === r.status) return;
    saving.current = true;
    setSavingId(r.id);
    setError('');
    setNotice('');
    try {
      const res = await fetch(updateUrl(r.id), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data: { error?: string; emailSent?: boolean | null } = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          res.status === 401
            ? 'Session expired. Please refresh the page or log in again.'
            : data.error || 'Could not update the status.'
        );
      }

      setReports((prev) => prev.map((x) => (x.id === r.id ? { ...x, status } : x)));
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[r.id];
        return next;
      });
      const mail =
        data.emailSent === true
          ? ' Email sent to the user.'
          : data.emailSent === false
          ? ' Status saved'
          : '';
      setNotice(`Report ${r.id.slice(0, 8)} is now "${STATUS[status].label}".${mail}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error while updating the status.');
    } finally {
      saving.current = false;
      setSavingId('');
    }
  }

  const shown = useMemo(() => reports.filter((r) => !filter || r.status === filter), [reports, filter]);

  const pendingCount = reports.filter((r) => r.status === 'pending').length;

  return (
    <>
      <style>{STYLES}</style>

      <div className="dash-head">
        <div>
          <h1 className="dash-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            Reports{' '}
            <button
              type="button"
              className="rp-bell"
              onClick={() => {
                setNewCount(0);
                ring(); // test beep
              }}
              title="Clear new-report count"
              style={{
                border: 0,
                background: newCount > 0 ? '#fde7e5' : '#f1efe4',
                cursor: 'pointer',
                fontSize: 16,
                lineHeight: 1,
                padding: '6px 10px',
                borderRadius: 999,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              🔔 {newCount > 0 && <b style={{ color: '#b3261e', fontSize: 14 }}>{newCount}</b>}
            </button>
          </h1>
          <p className="dash-lead">
            {reports.length} total, {pendingCount} waiting for review. The list refreshes every 10 seconds.
          </p>
          {!soundReady && (
            <p style={{ color: '#8a5a00', fontSize: 13 }}>
              
            </p>
          )}
        </div>
      </div>

      {toast && (
        <div
          role="status"
          style={{
            background: C.green,
            color: '#fff',
            padding: '12px 16px',
            borderRadius: 12,
            marginBottom: 14,
            fontWeight: 600,
            boxShadow: '0 6px 18px rgba(10,66,40,0.22)',
          }}
        >
          {toast}
        </div>
      )}
      {notice && (
        <p
          role="status"
          style={{
            color: C.green,
            fontWeight: 600,
            background: '#e3f4e8',
            border: '1px solid #c7e6d2',
            padding: '10px 14px',
            borderRadius: 10,
            margin: '0 0 14px',
          }}
        >
          {notice}
        </p>
      )}
      {error && (
        <p
          role="alert"
          style={{
            color: '#b3261e',
            fontWeight: 600,
            background: '#fde7e5',
            border: '1px solid #f6c9c5',
            padding: '10px 14px',
            borderRadius: 10,
            margin: '0 0 14px',
          }}
        >
          {error}
        </p>
      )}

      <div className="dash-panel">
        <div className="rp-filterbar">
          <label htmlFor="rep-filter" style={{ fontWeight: 600 }}>Show</label>
          <select
            id="rep-filter"
            className="rp-select"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            style={{ minWidth: 190 }}
          >
            <option value="">All reports</option>
            <option value="pending">Pending</option>
            <option value="duplicate">Duplicate detected</option>
            <option value="accepted">Accepted</option>
            <option value="rejected">Rejected</option>
          </select>
          <span className="rp-chip">{shown.length} shown</span>
        </div>

        <div className="rp-wrap">
          <div className="rp-scroll">
            <table className="rp-table">
              <thead>
                <tr>
                  {['Photo', 'Report', 'Area / Bin', 'Location', 'Time', 'Note', 'Email', 'Status', 'Update'].map((h) => (
                    <th key={h} style={th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr><td colSpan={9} style={{ padding: 28, textAlign: 'center', color: C.muted }}>Loading reports…</td></tr>
                )}
                {!loading && shown.length === 0 && (
                  <tr><td colSpan={9} style={{ padding: 28, textAlign: 'center', color: C.muted }}>No reports match this filter.</td></tr>
                )}
                {shown.map((r) => {
                  const st = STATUS[r.status] || STATUS.pending;
                  const draft = drafts[r.id] || r.status;
                  const changed = draft !== r.status;
                  const hasCoords = r.lat != null && r.lng != null;
                  return (
                    <tr key={r.id} className={r.status === 'duplicate' ? 'rp-dup' : undefined}>
                      <td style={{ ...td, width: 90 }}>
                        {r.photo_url ? (
                          <button
                            type="button"
                            className="rp-thumb"
                            onClick={() => setZoom(r.photo_url as string)}
                            aria-label="View photo"
                            style={{ padding: 0, border: 0, background: 'none', cursor: 'zoom-in', borderRadius: 10, overflow: 'hidden', display: 'block' }}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={thumb(r.photo_url)}
                              width={64}
                              height={64}
                              alt="Report photo"
                              loading="lazy"
                              style={{ borderRadius: 10, objectFit: 'cover', display: 'block', border: `1px solid ${C.line}` }}
                            />
                          </button>
                        ) : (
                          <span style={{ color: C.muted }}>-</span>
                        )}
                      </td>
                      <td style={td}><span className="rp-id">{String(r.id).slice(0, 8)}</span></td>
                      <td style={td}>
                        <div style={{ fontWeight: 600 }}>{r.area}</div>
                        <div style={sub}>{r.bin_id ? `Bin ${r.bin_id}` : 'No bin ID'}</div>
                      </td>
                      <td style={td}>
                        {hasCoords ? (
                          <a
                            className="rp-link"
                            target="_blank"
                            rel="noreferrer"
                            href={`https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lng}#map=19/${r.lat}/${r.lng}`}
                          >
                            Open map
                          </a>
                        ) : (
                          <span style={{ color: C.muted }}>-</span>
                        )}
                        {r.accuracy_m != null && <div style={sub}>±{r.accuracy_m} m</div>}
                        {r.location_source && <div style={sub}>{r.location_source}</div>}
                      </td>
                      <td style={{ ...td, whiteSpace: 'nowrap' }}>
                        <div>{fmt(r.server_time)}</div>
                        {r.client_time && fmt(r.client_time) !== fmt(r.server_time) && (
                          <div style={sub}>Device: {fmt(r.client_time)}</div>
                        )}
                      </td>
                      <td style={{ ...td, minWidth: 160, maxWidth: 220, overflowWrap: 'anywhere', lineHeight: 1.45 }}>
                        {r.note || <span style={{ color: C.muted }}>-</span>}
                      </td>
                      <td style={{ ...td, overflowWrap: 'anywhere', minWidth: 140 }}>
                        {r.tracker_email || <span style={{ color: C.muted }}>-</span>}
                      </td>
                      <td style={td}>
                        <span className="rp-badge" style={{ background: st.bg, color: st.color }}>
                          <i />
                          {st.label}
                        </span>
                      </td>
                      <td style={{ ...td, whiteSpace: 'nowrap' }}>
                        <div className="rp-update">
                          <select
                            className="rp-select"
                            value={draft}
                            onChange={(e) => setDrafts((p) => ({ ...p, [r.id]: e.target.value as Status }))}
                            aria-label="Change status"
                          >
                            {STATUS_KEYS.map((k) => (
                              <option key={k} value={k}>{STATUS[k].label}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="dash-btn"
                            disabled={!changed || savingId === r.id}
                            onClick={() => saveStatus(r)}
                          >
                            {savingId === r.id ? 'Saving…' : 'Save'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {zoom && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setZoom('')}
          style={{
            position: 'fixed', inset: 0, zIndex: 50, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 16, padding: 20,
            background: 'rgba(10,20,14,0.82)', backdropFilter: 'blur(3px)',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={zoom}
            alt="Report photo (large)"
            style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: 14, boxShadow: '0 20px 60px rgba(0,0,0,0.45)' }}
          />
          <button type="button" className="dash-btn" onClick={() => setZoom('')}>Close</button>
        </div>
      )}
    </>
  );
}