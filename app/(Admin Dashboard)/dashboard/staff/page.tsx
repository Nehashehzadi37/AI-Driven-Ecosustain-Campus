'use client';

import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';

type Role = 'sweeper' | 'incharge';
type Staff = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  tempPassword: string | null;
  resetRequested: boolean;
};
type ApiStaff = {
  id: string;
  full_name: string | null;
  email: string;
  role: Role;
  is_active: boolean;
  temp_password: string | null;
  reset_requested: boolean;
};
type Mode = 'add' | 'edit';
type Form = { name: string; email: string; role: Role; password: string };

const ROLE_LABEL: Record<Role, string> = { sweeper: 'Sweeper', incharge: 'Waste In-Charge' };
const EMPTY_FORM: Form = { name: '', email: '', role: 'sweeper', password: '' };

const validEmail = (v: string) => /^\S+@\S+\.\S+$/.test(v);

function makePassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = new Uint32Array(10);
  crypto.getRandomValues(bytes);
  let out = '';
  bytes.forEach((b) => { out += chars[b % chars.length]; });
  return out + '7';
}

function toStaff(s: ApiStaff): Staff {
  return {
    id: s.id,
    name: s.full_name || s.email,
    email: s.email,
    role: s.role,
    active: s.is_active,
    tempPassword: s.temp_password,
    resetRequested: Boolean(s.reset_requested),
  };
}

async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error ?? `Server error (${res.status}) on ${method} ${url}`);
  }
  return data;
}

function CopyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

export default function StaffPage() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | Role>('all');
  const [mode, setMode] = useState<Mode | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function loadStaff() {
    try {
      const data = await api('/api/admin/staff', 'GET');
      setStaff((data.staff as ApiStaff[]).map(toStaff));
      setLoadError('');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load staff.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStaff();
    // nayi requests ke liye har 30 second mein list dobara load hoti hai
    const timer = setInterval(loadStaff, 30000);
    return () => clearInterval(timer);
  }, []);

  const pendingCount = useMemo(() => staff.filter((s) => s.resetRequested).length, [staff]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff
      .filter((s) => {
        const okRole = roleFilter === 'all' || s.role === roleFilter;
        const okSearch = !q || s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q);
        return okRole && okSearch;
      })
      // reset requests wali rows sab se upar
      .sort((a, b) => Number(b.resetRequested) - Number(a.resetRequested));
  }, [staff, search, roleFilter]);

  function openAdd() {
    setForm({ ...EMPTY_FORM, password: makePassword() });
    setFormError('');
    setEditId(null);
    setMode('add');
  }

  function openEdit(s: Staff) {
    setForm({ name: s.name, email: s.email, role: s.role, password: '' });
    setFormError('');
    setEditId(s.id);
    setMode('edit');
  }

  function closeModal() {
    setMode(null);
    setEditId(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError('');
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();

    if (name.length < 3) return setFormError('Please enter the full name (at least 3 characters).');

    if (mode === 'add') {
      if (!validEmail(email)) return setFormError('Please enter a valid email.');
      if (staff.some((s) => s.email.toLowerCase() === email)) return setFormError('A staff account with this email already exists.');
      if (form.password.length < 8) return setFormError('Temporary password must be at least 8 characters.');
    }

    setSubmitting(true);
    try {
      if (mode === 'add') {
        await api('/api/admin/create-staff', 'POST', {
          full_name: name,
          email,
          password: form.password,
          role: form.role,
        });
      } else if (editId) {
        await api('/api/admin/staff', 'PATCH', { id: editId, full_name: name, role: form.role });
      }
      await loadStaff();
      closeModal();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleActive(s: Staff) {
    const word = s.active ? 'deactivate' : 'activate';
    if (!window.confirm(`Do you want to ${word} ${s.name}'s account?`)) return;
    try {
      await api('/api/admin/staff', 'PATCH', { id: s.id, is_active: !s.active });
      await loadStaff();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not update the staff account.');
    }
  }

  async function resetPassword(s: Staff) {
    if (!window.confirm(`Generate a new temporary password for ${s.name}?`)) return;
    try {
      await api('/api/admin/staff', 'PATCH', { id: s.id, password: makePassword() });
      await loadStaff();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not reset the password.');
    }
  }

  async function deleteStaff(s: Staff) {
    if (!window.confirm(`Permanently delete ${s.name}'s account? This cannot be undone.`)) return;
    try {
      await api('/api/admin/staff', 'DELETE', { id: s.id });
      await loadStaff();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not delete the staff account.');
    }
  }

  async function copyPassword(id: string, password: string) {
    try {
      await navigator.clipboard.writeText(password);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1500);
    } catch {
      window.alert('Copy nahi hua. Password ko manually select karke copy karein.');
    }
  }

  return (
    <>
      <div className="dash-head">
        <div>
          <h1 className="dash-title">Staff accounts</h1>
          <p className="dash-lead">Create and manage accounts for sweepers and waste in-charge. Staff cannot register themselves.</p>
        </div>
        <button type="button" className="dash-btn" onClick={openAdd}>+ Add staff</button>
      </div>

      {pendingCount > 0 && (
        <div className="dash-request-banner" role="status">
          {pendingCount === 1
            ? '1 staff member has asked for a password reset.'
            : `${pendingCount} staff members have asked for a password reset.`}{' '}
          Use <strong>Reset password</strong> on the highlighted rows and share the new password with them.
        </div>
      )}

      <div className="dash-toolbar">
        <div className="dash-search">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4D5B52" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input
            className="dash-input"
            type="search"
            placeholder="Search by name or email"
            aria-label="Search staff"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="dash-select"
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as 'all' | Role)}
        >
          <option value="all">All roles</option>
          <option value="sweeper">Sweeper</option>
          <option value="incharge">Waste In-Charge</option>
        </select>
      </div>

      {loadError && <p className="dash-error" role="alert">{loadError}</p>}

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Password</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((s) => (
              <tr key={s.id} className={s.resetRequested ? 'dash-row-request' : undefined}>
                <td>
                  <div className="dash-person">
                    <div className="dash-person-avatar">{s.name.charAt(0).toUpperCase()}</div>
                    <div>
                      <div className="dash-person-name">{s.name}</div>
                      <div className="dash-person-mail">{s.email}</div>
                    </div>
                  </div>
                </td>
                <td><span className={`dash-pill dash-pill-${s.role}`}>{ROLE_LABEL[s.role] ?? s.role}</span></td>
                <td>
                  {s.tempPassword ? (
                    <div className="dash-pw-cell">
                      <code>{s.tempPassword}</code>
                      <button
                        type="button"
                        className="dash-mini dash-icon-btn"
                        onClick={() => copyPassword(s.id, s.tempPassword as string)}
                        aria-label="Copy password"
                        title={copiedId === s.id ? 'Copied' : 'Copy password'}
                      >
                        {copiedId === s.id ? <CheckIcon /> : <CopyIcon />}
                      </button>
                    </div>
                  ) : (
                    <span className="dash-person-mail">Not set. Use Reset password</span>
                  )}
                </td>
                <td>
                  <div className="dash-status-cell">
                    <span className={`dash-pill ${s.active ? 'dash-pill-on' : 'dash-pill-off'}`}>{s.active ? 'Active' : 'Inactive'}</span>
                    {s.resetRequested && <span className="dash-pill dash-pill-request">Reset requested</span>}
                  </div>
                </td>
                <td>
                  <div className="dash-actions">
                    <button type="button" className="dash-mini" onClick={() => openEdit(s)}>Edit</button>
                    <button
                      type="button"
                      className={`dash-mini${s.resetRequested ? ' dash-mini-highlight' : ''}`}
                      onClick={() => resetPassword(s)}
                    >
                      Reset password
                    </button>
                    <button type="button" className={`dash-mini${s.active ? ' dash-mini-danger' : ''}`} onClick={() => toggleActive(s)}>
                      {s.active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      className="dash-mini dash-mini-danger dash-icon-btn"
                      onClick={() => deleteStaff(s)}
                      aria-label={`Delete ${s.name}`}
                      title="Delete staff"
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && <div className="dash-empty">Loading staff...</div>}
        {!loading && visible.length === 0 && !loadError && (
          <div className="dash-empty">No staff found. Try another search or filter.</div>
        )}
      </div>
      <p className="dash-count">Showing {visible.length} of {staff.length} staff accounts</p>

      {mode && (
        <div className="dash-overlay" onClick={closeModal}>
          <div className="dash-modal" role="dialog" aria-modal="true" aria-label={mode === 'add' ? 'Add staff' : 'Edit staff'} onClick={(e) => e.stopPropagation()}>
            <h2>{mode === 'add' ? 'Add staff account' : 'Edit staff account'}</h2>
            <p className="dash-lead">
              {mode === 'add'
                ? 'The staff member signs in with this email and the temporary password.'
                : 'Email cannot be changed. You can update the name and role.'}
            </p>

            <form onSubmit={handleSubmit} noValidate className="dash-form">
              <div className="dash-field">
                <label htmlFor="staff-name" className="dash-label">Full name</label>
                <input
                  id="staff-name"
                  className="dash-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Ali Raza"
                />
              </div>

              <div className="dash-field">
                <label htmlFor="staff-email" className="dash-label">Email</label>
                <input
                  id="staff-email"
                  type="email"
                  className="dash-input"
                  value={form.email}
                  readOnly={mode === 'edit'}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@ecosustain.org"
                />
              </div>

              <div className="dash-field">
                <label htmlFor="staff-role" className="dash-label">Role</label>
                <select
                  id="staff-role"
                  className="dash-select"
                  style={{ width: '100%' }}
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                >
                  <option value="sweeper">Sweeper</option>
                  <option value="incharge">Waste In-Charge</option>
                </select>
              </div>

              {mode === 'add' && (
                <div className="dash-field">
                  <label htmlFor="staff-pw" className="dash-label">Temporary password</label>
                  <div className="dash-pw-row">
                    <input
                      id="staff-pw"
                      className="dash-input"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                    <button type="button" className="dash-btn dash-btn-ghost" onClick={() => setForm({ ...form, password: makePassword() })}>
                      Generate
                    </button>
                  </div>
                  <p className="dash-hint">At least 8 characters. It will appear in the table after you create the account.</p>
                </div>
              )}

              <p className="dash-error" role="alert" aria-live="polite">{formError}</p>

              <div className="dash-modal-actions">
                <button type="button" className="dash-btn dash-btn-ghost" onClick={closeModal} disabled={submitting}>Cancel</button>
                <button type="submit" className="dash-btn" disabled={submitting}>
                  {submitting ? 'Saving...' : mode === 'add' ? 'Create account' : 'Save changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}