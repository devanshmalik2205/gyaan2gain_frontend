import React, { useState, useEffect } from 'react';
import {
  Briefcase, Plus, PauseCircle, PlayCircle, Edit3, Check, X, Sparkles
} from 'lucide-react';
import Loader from '../ui/Loader.jsx';
import { formatPricingUnit } from './MarketplaceModals.jsx';

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:10000';

export default function MyListingsSection({ user, onOpenCreateListing, onToast }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ price: '', pricing_type: 'PER_HOUR', trial_available: true });
  const [busyId, setBusyId] = useState(null);

  const loadMyListings = async () => {
    if (!user || user.isGuest) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${BACKEND_URL}/api/listings/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setListings(data.listings || []);
      }
    } catch (err) {
      console.error('Failed to load my listings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMyListings();
  }, [user]);

  const handleToggleStatus = async (listing) => {
    const nextStatus = listing.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    setBusyId(listing.listing_id);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${BACKEND_URL}/api/listings/${listing.listing_id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Failed to update status');

      setListings((prev) =>
        prev.map((item) => (item.listing_id === listing.listing_id ? { ...item, status: nextStatus } : item))
      );
      onToast?.(`Listing ${nextStatus === 'ACTIVE' ? 'activated' : 'paused'}.`);
    } catch (err) {
      onToast?.(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const startEditing = (listing) => {
    setEditingId(listing.listing_id);
    setEditForm({
      price: String(Number(listing.price || 0)),
      pricing_type: listing.pricing_type,
      trial_available: Boolean(listing.trial_available),
    });
  };

  const handleSaveEdit = async (listingId) => {
    setBusyId(listingId);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${BACKEND_URL}/api/listings/${listingId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          price: Number(editForm.price || 0),
          pricing_type: editForm.pricing_type,
          trial_available: editForm.trial_available,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Failed to save listing changes');

      setListings((prev) =>
        prev.map((item) => (item.listing_id === listingId ? { ...item, ...data.listing } : item))
      );
      setEditingId(null);
      onToast?.('Listing pricing & trial settings updated.');
    } catch (err) {
      onToast?.(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="py-12 flex justify-center">
        <Loader size={34} />
      </div>
    );
  }

  return (
    <div className="rounded-[2rem] bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 p-6 sm:p-8 space-y-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-indigo-500" />
            My Published Service Listings ({listings.length})
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-gray-400">
            Pause visibility, adjust session rates, or toggle 48-hour trial eligibility.
          </p>
        </div>

        {onOpenCreateListing && (
          <button
            type="button"
            onClick={onOpenCreateListing}
            className="px-4 py-2.5 rounded-full bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 w-fit cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Listing
          </button>
        )}
      </div>

      {listings.length === 0 ? (
        <div className="py-12 text-center rounded-3xl bg-[#f4f4f1] dark:bg-white/[0.03] space-y-3">
          <Sparkles className="w-8 h-8 mx-auto text-indigo-400" />
          <p className="text-sm font-bold text-slate-700 dark:text-gray-300">
            You haven’t published any service listings yet.
          </p>
          {onOpenCreateListing && (
            <button
              type="button"
              onClick={onOpenCreateListing}
              className="px-5 py-2.5 rounded-full bg-[#111318] dark:bg-indigo-600 text-white text-xs font-bold cursor-pointer"
            >
              Publish Your First Skill
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {listings.map((item) => {
            const isEditing = editingId === item.listing_id;
            const busy = busyId === item.listing_id;
            const isActive = item.status === 'ACTIVE';

            return (
              <div
                key={item.listing_id}
                className="rounded-2xl bg-[#f8f8f6] dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                          isActive
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {item.status}
                      </span>
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-300">
                        {item.skill_name}
                      </span>
                      {item.trial_available && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#111318] text-white">
                          48h Trial
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-extrabold text-slate-950 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-gray-400 line-clamp-1">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-base font-extrabold text-slate-950 dark:text-white mr-2">
                      {Number(item.price) === 0
                        ? 'Free Swap'
                        : `₹${Number(item.price).toFixed(0)}${formatPricingUnit(item.pricing_type)}`}
                    </span>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => (isEditing ? setEditingId(null) : startEditing(item))}
                      className="p-2 rounded-xl bg-white dark:bg-white/10 text-slate-700 dark:text-gray-200 hover:opacity-80 cursor-pointer"
                      title="Edit Price & Trial"
                    >
                      {isEditing ? <X className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleStatus(item)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                        isActive
                          ? 'bg-amber-400/20 text-amber-800 dark:text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {isActive ? (
                        <>
                          <PauseCircle className="w-3.5 h-3.5" /> Pause
                        </>
                      ) : (
                        <>
                          <PlayCircle className="w-3.5 h-3.5" /> Activate
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Inline Price / Trial Editor */}
                {isEditing && (
                  <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-center">
                    <input
                      type="number"
                      min="0"
                      value={editForm.price}
                      onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                      className="px-4 py-2 rounded-xl bg-white dark:bg-white/10 text-xs font-bold text-slate-900 dark:text-white outline-none"
                      placeholder="Price (₹)"
                    />
                    <select
                      value={editForm.pricing_type}
                      onChange={(e) => setEditForm({ ...editForm, pricing_type: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-white dark:bg-[#0d101d] text-xs font-bold text-slate-900 dark:text-white outline-none"
                    >
                      <option value="PER_HOUR">Per Hour</option>
                      <option value="PER_SESSION">Per Session</option>
                      <option value="PER_DAY">Per Day</option>
                      <option value="FIXED">Fixed</option>
                    </select>
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-gray-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editForm.trial_available}
                        onChange={(e) => setEditForm({ ...editForm, trial_available: e.target.checked })}
                        className="accent-indigo-600"
                      />
                      48h Trial Eligible
                    </label>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSaveEdit(item.listing_id)}
                      className="py-2 px-4 rounded-xl bg-[#111318] dark:bg-indigo-600 text-white text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Save
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}