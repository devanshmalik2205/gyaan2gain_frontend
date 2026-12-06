import React, { useState, useEffect } from 'react';
import {
  Briefcase, Plus, PauseCircle, PlayCircle, Edit3, Check, X, Sparkles, Calendar, Trash2
} from 'lucide-react';
import Loader from '../ui/Loader.jsx';
import { formatPricingUnit } from './MarketplaceModals.jsx';
import {
  getListingDailyLimit,
  saveStoredDailyLimit,
  getListingSchedule,
  saveStoredListingSchedule,
  getListingContact,
  deleteStoredListingMeta,
  readDeletedListingIds,
  markListingDeletedLocally,
  getLocalDateKey,
  formatTime12h,
  encodeMetaTag,
  stripMetaTag,
} from '../utils/listingLimits.js';
import { useRealtimeSync, emitSync } from '../utils/useRealtimeSync.js';

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:10000';

export default function MyListingsSection({ user, onOpenCreateListing, onListingDeleted, onToast }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [editForm, setEditForm] = useState({ price: '', pricing_type: 'PER_HOUR', trial_available: true, max_daily_sessions: '3', schedule_slots: [] });
  const [slotDraft, setSlotDraft] = useState(() => ({ date: getLocalDateKey(new Date()), start_time: '18:00', end_time: '19:00' }));
  const [busyId, setBusyId] = useState(null);

  const loadMyListings = async ({ silent = false } = {}) => {
    if (!user || user.isGuest) {
      if (!silent) setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${BACKEND_URL}/api/listings/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const deletedIds = new Set(readDeletedListingIds());
        setListings(
          (data.listings || []).filter(
            (l) => !deletedIds.has(l.listing_id) && l.status !== 'DELETED' && l.status !== 'ARCHIVED'
          )
        );
      }
    } catch (err) {
      if (!silent) console.error('Failed to load my listings:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadMyListings();
  }, [user]);

  useRealtimeSync(() => loadMyListings({ silent: true }), {
    topics: ['listings', 'bookings'],
    intervalMs: 8000,
    enabled: Boolean(user && !user.isGuest),
  });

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
      emitSync(['listings']);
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
      max_daily_sessions: String(getListingDailyLimit(listing)),
      schedule_slots: getListingSchedule(listing),
    });
  };

  const handleAddEditSlot = () => {
    if (!slotDraft.date || !slotDraft.start_time || !slotDraft.end_time) return;
    if (slotDraft.end_time <= slotDraft.start_time) return;
    const newSlot = {
      id: `slot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: slotDraft.date,
      start_time: slotDraft.start_time,
      end_time: slotDraft.end_time,
    };
    setEditForm((prev) => ({
      ...prev,
      schedule_slots: [...(prev.schedule_slots || []), newSlot].sort((a, b) =>
        `${a.date}T${a.start_time}`.localeCompare(`${b.date}T${b.start_time}`)
      ),
    }));
  };

  const handleSaveEdit = async (listingId) => {
    setBusyId(listingId);
    try {
      const parsedDailyLimit = Math.max(0, Math.floor(Number(editForm.max_daily_sessions || 0)));
      const nextSlots = editForm.schedule_slots || [];
      const currentItem = listings.find((l) => l.listing_id === listingId);
      const existingContact = getListingContact(currentItem);
      const encodedDescription = currentItem
        ? encodeMetaTag(currentItem.description, {
            maxDaily: parsedDailyLimit,
            slots: nextSlots.map((s) => ({
              date: s.date,
              start_time: s.start_time,
              end_time: s.end_time,
            })),
            phone: existingContact.phone || '',
            email: existingContact.email || '',
          })
        : undefined;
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
          max_daily_sessions: parsedDailyLimit,
          schedule_slots: nextSlots,
          ...(encodedDescription !== undefined ? { description: encodedDescription } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Failed to save listing changes');

      saveStoredDailyLimit(listingId, parsedDailyLimit);
      saveStoredListingSchedule(listingId, nextSlots);
      setListings((prev) =>
        prev.map((item) =>
          item.listing_id === listingId
            ? { ...item, ...data.listing, max_daily_sessions: parsedDailyLimit, schedule_slots: nextSlots }
            : item
        )
      );
      setEditingId(null);
      emitSync(['listings']);
      onToast?.('Listing schedule, pricing & daily limit updated.');
    } catch (err) {
      onToast?.(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteListing = async (listingId) => {
    setBusyId(listingId);
    try {
      const token = await user.getIdToken();
      let res = await fetch(`${BACKEND_URL}/api/listings/${listingId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      // Graceful fallback if backend only supports PATCH status instead of DELETE
      if (res.status === 404 || res.status === 405) {
        res = await fetch(`${BACKEND_URL}/api/listings/${listingId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: 'PAUSED' }),
        });
        markListingDeletedLocally(listingId);
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to delete listing');
      }

      deleteStoredListingMeta(listingId);
      setListings((prev) => prev.filter((item) => item.listing_id !== listingId));
      setConfirmDeleteId(null);
      if (editingId === listingId) setEditingId(null);
      emitSync(['listings']);
      onListingDeleted?.(listingId);
      onToast?.('Listing deleted.');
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
            Control your own daily session cap per skill (or set unlimited), adjust rates, pause visibility, or toggle 48-hour trials.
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
                      {(() => {
                        const cap = getListingDailyLimit(item);
                        return (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                            {cap === 0 ? 'Unlimited/day' : `Max ${cap}/day`}
                          </span>
                        );
                      })()}
                    </div>
                    <h3 className="text-base font-extrabold text-slate-950 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-gray-400 line-clamp-1">
                      {stripMetaTag(item.description)}
                    </p>
                    {(() => {
                      const slots = getListingSchedule(item);
                      if (slots.length === 0) return null;
                      return (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {slots.slice(0, 4).map((slot) => (
                            <span
                              key={slot.id}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white dark:bg-white/10 text-[10px] font-bold text-slate-700 dark:text-gray-200 border border-slate-200/70 dark:border-white/10"
                            >
                              <Calendar className="w-2.5 h-2.5 text-indigo-500" />
                              {new Date(`${slot.date}T00:00:00`).toLocaleDateString([], { month: 'short', day: 'numeric' })} · {formatTime12h(slot.start_time)}
                            </span>
                          ))}
                          {slots.length > 4 && (
                            <span className="text-[10px] font-bold text-slate-400">+{slots.length - 4} more</span>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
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

                    {confirmDeleteId === item.listing_id ? (
                      <div className="flex items-center gap-1 bg-rose-500/15 px-2 py-1 rounded-xl">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDeleteListing(item.listing_id)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-extrabold cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="p-1 text-rose-700 dark:text-rose-300 cursor-pointer"
                          title="Cancel"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDeleteId(item.listing_id)}
                        className="p-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                        title="Delete Listing"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Price / Daily Limit / Schedule / Trial Editor */}
                {isEditing && (
                  <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-center">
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
                      <input
                        type="number"
                        min="0"
                        max="25"
                        value={editForm.max_daily_sessions}
                        onChange={(e) => setEditForm({ ...editForm, max_daily_sessions: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-white dark:bg-white/10 text-xs font-bold text-slate-900 dark:text-white outline-none"
                        placeholder="Max/day (0=∞)"
                        title="Max sessions per day (0 = Unlimited)"
                      />
                      <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-gray-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editForm.trial_available}
                          onChange={(e) => setEditForm({ ...editForm, trial_available: e.target.checked })}
                          className="accent-indigo-600"
                        />
                        48h Trial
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

                    <div className="space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="date"
                          min={getLocalDateKey(new Date())}
                          value={slotDraft.date}
                          onChange={(e) => setSlotDraft({ ...slotDraft, date: e.target.value })}
                          className="sm:col-span-4 px-3 py-2 rounded-xl bg-white dark:bg-[#0d101d] text-xs font-bold text-slate-900 dark:text-white outline-none"
                        />
                        <input
                          type="time"
                          value={slotDraft.start_time}
                          onChange={(e) => setSlotDraft({ ...slotDraft, start_time: e.target.value })}
                          className="sm:col-span-3 px-3 py-2 rounded-xl bg-white dark:bg-[#0d101d] text-xs font-bold text-slate-900 dark:text-white outline-none"
                        />
                        <input
                          type="time"
                          value={slotDraft.end_time}
                          onChange={(e) => setSlotDraft({ ...slotDraft, end_time: e.target.value })}
                          className="sm:col-span-3 px-3 py-2 rounded-xl bg-white dark:bg-[#0d101d] text-xs font-bold text-slate-900 dark:text-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleAddEditSlot}
                          className="sm:col-span-2 py-2 px-3 rounded-xl bg-teal-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                        >
                          + Slot
                        </button>
                      </div>

                      {(editForm.schedule_slots || []).length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {editForm.schedule_slots.map((slot) => (
                            <span
                              key={slot.id}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-200 text-[11px] font-bold"
                            >
                              {new Date(`${slot.date}T00:00:00`).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} · {formatTime12h(slot.start_time)}–{formatTime12h(slot.end_time)}
                              <button
                                type="button"
                                onClick={() =>
                                  setEditForm((prev) => ({
                                    ...prev,
                                    schedule_slots: prev.schedule_slots.filter((s) => s.id !== slot.id),
                                  }))
                                }
                                className="hover:text-rose-500 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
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