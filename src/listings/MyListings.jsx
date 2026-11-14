import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, EyeOff, Eye, Trash2, X, Check } from 'lucide-react';
import Loader from '../ui/Loader.jsx';

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:10000';

const PRICING_LABELS = { PER_HOUR: 'per hour', PER_SESSION: 'per session', FIXED: 'fixed price' };
const EMPTY_FORM = { skill_id: '', title: '', description: '', pricing_type: 'PER_HOUR', price: '', trial_available: false };

const INPUT = 'w-full px-4 py-3 rounded-xl bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 dark:bg-white/5 dark:text-white dark:border-white/10 dark:placeholder-gray-500 text-sm';
const CARD = 'rounded-2xl border border-indigo-900/10 bg-white/70 backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.035]';

export default function MyListings({ user }) {
  const [listings, setListings] = useState([]);
  const [skills, setSkills] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const canUse = user && !user.isGuest && typeof user.getIdToken === 'function';

  // Talks to the backend with the Firebase token attached
  const api = useCallback(async (path, options = {}) => {
    const token = await user.getIdToken();
    const res = await fetch(`${BACKEND_URL}/api/listings${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) throw new Error(data.message || 'Something went wrong');
    return data;
  }, [user]);

  const load = useCallback(async () => {
    try {
      const data = await api('/mine');
      setListings(data.listings);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    if (!canUse) { setLoading(false); return; }
    load();
    fetch(`${BACKEND_URL}/api/skills`)
      .then((r) => r.json())
      .then((d) => setSkills(d.skills || []))
      .catch(() => {});
  }, [canUse, load]);

  const openCreate = () => { setEditingId(null); setForm(EMPTY_FORM); setError(''); setShowForm(true); };

  const openEdit = (l) => {
    setEditingId(l.listing_id);
    setForm({
      skill_id: l.skill_id || '',
      title: l.title,
      description: l.description || '',
      pricing_type: l.pricing_type,
      price: l.price,
      trial_available: l.trial_available,
    });
    setError('');
    setShowForm(true);
  };

  const closeForm = () => { setShowForm(false); setEditingId(null); setForm(EMPTY_FORM); };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const body = JSON.stringify({ ...form, skill_id: form.skill_id || null, price: Number(form.price) || 0 });
      if (editingId) await api(`/${editingId}`, { method: 'PATCH', body });
      else await api('', { method: 'POST', body });
      closeForm();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (l) => {
    setError('');
    try {
      await api(`/${l.listing_id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: l.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' }),
      });
      await load();
    } catch (err) { setError(err.message); }
  };

  const handleDelete = async (l) => {
    if (!window.confirm(`Delete "${l.title}" permanently? This cannot be undone.`)) return;
    setError('');
    try {
      await api(`/${l.listing_id}`, { method: 'DELETE' });
      await load();
    } catch (err) { setError(err.message); }
  };

  if (!canUse) {
    return (
      <div className={`${CARD} p-8 text-center text-slate-600 dark:text-gray-400`}>
        Please sign in with an account to manage your listings.
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white">My Listings</h2>
          <p className="text-sm text-slate-600 dark:text-gray-400">Services you offer to other learners.</p>
        </div>
        {!showForm && (
          <button onClick={openCreate}
            className="flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-indigo-600 to-sky-500 text-white text-sm font-bold shadow-lg shadow-indigo-500/25 hover:-translate-y-0.5 transition-all">
            <Plus className="w-4 h-4" /> New listing
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 p-3 rounded-xl text-sm bg-red-50 text-red-600 border border-red-100 dark:bg-red-500/10 dark:border-red-500/20">
          <X className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSave} className={`${CARD} p-5 md:p-6 mb-6 space-y-4`}>
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">{editingId ? 'Edit listing' : 'Create a listing'}</h3>

          <select className={INPUT} value={form.skill_id} onChange={(e) => setForm({ ...form, skill_id: e.target.value })}>
            <option value="">Select a skill (optional)</option>
            {skills.map((s) => <option key={s.skill_id} value={s.skill_id}>{s.name}</option>)}
          </select>

          <input className={INPUT} placeholder="Title, e.g. Beginner guitar lessons" maxLength={150}
            value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />

          <textarea className={INPUT} rows={4} placeholder="Describe what you will teach"
            value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />

          <div className="flex gap-3">
            <select className={INPUT} value={form.pricing_type} onChange={(e) => setForm({ ...form, pricing_type: e.target.value })}>
              <option value="PER_HOUR">Per hour</option>
              <option value="PER_SESSION">Per session</option>
              <option value="FIXED">Fixed price</option>
            </select>
            <input type="number" min="0" step="1" className={INPUT} placeholder="Price in ₹"
              value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-gray-300 cursor-pointer">
            <input type="checkbox" checked={form.trial_available}
              onChange={(e) => setForm({ ...form, trial_available: e.target.checked })} />
            Offer a 48-hour trial
          </label>

          <div className="flex gap-3 pt-1">
            <button type="submit" disabled={saving}
              className="flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-indigo-600 to-sky-500 text-white text-sm font-bold disabled:opacity-70">
              {saving ? <Loader size={18} color="#ffffff" /> : <Check className="w-4 h-4" />}
              {editingId ? 'Save changes' : 'Publish listing'}
            </button>
            <button type="button" onClick={closeForm}
              className="px-6 py-3 rounded-full text-sm font-semibold text-slate-600 hover:bg-slate-900/5 dark:text-gray-300 dark:hover:bg-white/10">
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-16"><Loader size={36} /></div>
      ) : listings.length === 0 && !showForm ? (
        <div className={`${CARD} p-10 text-center text-slate-600 dark:text-gray-400`}>
          You have no listings yet. Click <b>New listing</b> to offer your first skill.
        </div>
      ) : (
        <div className="space-y-3">
          {listings.map((l) => (
            <div key={l.listing_id} className={`${CARD} p-5 ${l.status === 'INACTIVE' ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 dark:text-white truncate">{l.title}</h3>
                  {l.skill_name && <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">{l.skill_name}</p>}
                </div>
                <span className={`shrink-0 text-xs font-bold px-3 py-1 rounded-full ${l.status === 'ACTIVE'
                  ? 'bg-green-500/15 text-green-700 dark:text-green-300'
                  : 'bg-slate-500/15 text-slate-600 dark:text-gray-400'}`}>
                  {l.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                </span>
              </div>
              {l.description && <p className="mt-2 text-sm text-slate-600 dark:text-gray-400">{l.description}</p>}
              <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-gray-200">
                ₹{Number(l.price)} {PRICING_LABELS[l.pricing_type] || ''}{l.trial_available ? ' · 48h trial available' : ''}
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-sm">
                <button onClick={() => openEdit(l)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-700 dark:text-gray-200">
                  <Pencil className="w-4 h-4" /> Edit
                </button>
                <button onClick={() => toggleStatus(l)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-700 dark:text-gray-200">
                  {l.status === 'ACTIVE' ? <><EyeOff className="w-4 h-4" /> Deactivate</> : <><Eye className="w-4 h-4" /> Activate</>}
                </button>
                <button onClick={() => handleDelete(l)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-red-500/10 text-red-600 dark:text-red-400">
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
