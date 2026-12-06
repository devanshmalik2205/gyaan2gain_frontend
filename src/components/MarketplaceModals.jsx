import React, { useState, useEffect } from 'react';
import {
  X, Sparkles, Clock, Check, Star, MapPin, ShieldCheck,
  Calendar, AlertCircle, Zap, Award, Phone, Mail
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Loader from '../ui/Loader.jsx';
import { resolveAvatarSrc } from '../utils/profileAvatars.js';
import {
  getListingDailyLimit,
  saveStoredDailyLimit,
  DEFAULT_MAX_DAILY_SESSIONS,
  getListingSchedule,
  saveStoredListingSchedule,
  saveStoredListingContact,
  saveStoredBookingContact,
  isValidPhone,
  getLocalDateKey,
  formatTime12h,
  encodeMetaTag,
  stripMetaTag,
} from '../utils/listingLimits.js';
import { BookingSlotTimetable } from './InteractiveTimetable.jsx';
import { emitSync } from '../utils/useRealtimeSync.js';

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:10000';

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const formatPricingUnit = (pricingType) => {
  switch (pricingType) {
    case 'PER_HOUR':
      return '/hr';
    case 'PER_SESSION':
      return '/session';
    case 'PER_DAY':
      return '/day';
    case 'FIXED':
      return ' fixed';
    default:
      return '';
  }
};

// ==========================================
// 1. CREATE SERVICE LISTING MODAL
// ==========================================
const DEFAULT_SESSION_WINDOWS = [
  ['10:00', '11:00'],
  ['14:00', '15:00'],
  ['18:00', '19:00'],
  ['20:00', '21:00'],
  ['08:00', '09:00'],
  ['12:00', '13:00'],
];

function createDefaultSessionSlot(index) {
  const baseDate = new Date();
  const dayOffset = Math.floor(index / DEFAULT_SESSION_WINDOWS.length);
  baseDate.setDate(baseDate.getDate() + dayOffset);
  const [start_time, end_time] = DEFAULT_SESSION_WINDOWS[index % DEFAULT_SESSION_WINDOWS.length];
  return {
    id: `slot-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
    date: getLocalDateKey(baseDate),
    start_time,
    end_time,
  };
}

export function CreateListingModal({
  isOpen,
  onClose,
  user,
  teachSkills = [],
  onListingCreated,
  onRequireSignIn,
}) {
  const [allSkills, setAllSkills] = useState([]);
  const [useCustomSkill, setUseCustomSkill] = useState(false);
  const [form, setForm] = useState({
    skill_id: '',
    custom_skill_name: '',
    title: '',
    description: '',
    pricing_type: 'PER_HOUR',
    price: '400',
    max_daily_sessions: String(DEFAULT_MAX_DAILY_SESSIONS),
    contact_phone: '',
    contact_email: user?.email || '',
    trial_available: true,
  });
  const [scheduleSlots, setScheduleSlots] = useState(() =>
    Array.from({ length: DEFAULT_MAX_DAILY_SESSIONS }, (_, idx) => createDefaultSessionSlot(idx))
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const syncSessionRows = (nextCountRaw) => {
    const n = Math.max(0, Math.min(12, Math.floor(Number(nextCountRaw) || 0)));
    setScheduleSlots((prev) => {
      if (n === 0) {
        return prev.length > 0 ? prev : [createDefaultSessionSlot(0)];
      }
      if (prev.length === n) return prev;
      if (prev.length > n) return prev.slice(0, n);
      const next = [...prev];
      for (let i = prev.length; i < n; i++) {
        next.push(createDefaultSessionSlot(i));
      }
      return next;
    });
  };

  const handleDailyLimitChange = (val) => {
    setForm((prev) => ({ ...prev, max_daily_sessions: String(val) }));
    syncSessionRows(val);
  };

  const handleUpdateSessionSlot = (slotId, field, value) => {
    setScheduleSlots((prev) =>
      prev.map((s) => (s.id === slotId ? { ...s, [field]: value } : s))
    );
  };

  const handleAddExtraSessionSlot = () => {
    setScheduleSlots((prev) => [...prev, createDefaultSessionSlot(prev.length)]);
  };

  const handleRemoveScheduleSlot = (slotId) => {
    setScheduleSlots((prev) => prev.filter((s) => s.id !== slotId));
  };

  useEffect(() => {
    if (!isOpen) return;
    if (user?.email && !form.contact_email) {
      setForm((prev) => ({ ...prev, contact_email: user.email }));
    }
    if (teachSkills.length > 0 && !form.skill_id) {
      setForm((prev) => ({ ...prev, skill_id: teachSkills[0].skill_id }));
    }
    (async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/skills`);
        if (res.ok) {
          const data = await res.json();
          setAllSkills(data.skills || []);
        }
      } catch (e) {
        console.error('Failed to load skills for modal:', e);
      }
    })();
  }, [isOpen, teachSkills]);

  if (!isOpen) return null;

  const isGuest = Boolean(user?.isGuest || !user);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isGuest) {
      onRequireSignIn?.();
      return;
    }

    setError('');
    if (!isValidPhone(form.contact_phone)) {
      setError('Please enter a valid phone number (at least 10 digits) so students can contact you.');
      return;
    }
    const parsedDailyLimit = Math.max(0, Math.floor(Number(form.max_daily_sessions || 0)));
    const validSlots = scheduleSlots.filter((s) => s.date && s.start_time && s.end_time);

    for (let i = 0; i < validSlots.length; i++) {
      if (validSlots[i].end_time <= validSlots[i].start_time) {
        setError(`Session ${i + 1}: end time must be after start time.`);
        return;
      }
    }
    if (parsedDailyLimit >= 2 && validSlots.length < Math.min(parsedDailyLimit, 12)) {
      setError(`Please set a date and time for all ${Math.min(parsedDailyLimit, 12)} sessions.`);
      return;
    }

    const sortedSlots = [...validSlots].sort((a, b) =>
      `${a.date}T${a.start_time}`.localeCompare(`${b.date}T${b.start_time}`)
    );

    setSubmitting(true);
    try {
      const token = await user.getIdToken();
      const compactSlots = sortedSlots.map((s) => ({
        date: s.date,
        start_time: s.start_time,
        end_time: s.end_time,
      }));
      const encodedDescription = encodeMetaTag(form.description, {
        maxDaily: parsedDailyLimit,
        slots: compactSlots,
        phone: form.contact_phone.trim(),
        email: form.contact_email.trim() || '',
      });
      const payload = {
        skill_id: useCustomSkill ? null : form.skill_id,
        custom_skill_name: useCustomSkill ? form.custom_skill_name : null,
        title: form.title,
        description: encodedDescription,
        pricing_type: form.pricing_type,
        price: Number(form.price || 0),
        max_daily_sessions: parsedDailyLimit,
        schedule_slots: sortedSlots,
        contact_phone: form.contact_phone.trim(),
        contact_email: form.contact_email.trim() || null,
        trial_available: form.trial_available,
      };

      const res = await fetch(`${BACKEND_URL}/api/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Could not publish listing');
      }

      if (data.listing?.listing_id) {
        saveStoredDailyLimit(data.listing.listing_id, parsedDailyLimit);
        saveStoredListingSchedule(data.listing.listing_id, sortedSlots);
        saveStoredListingContact(data.listing.listing_id, {
          phone: form.contact_phone.trim(),
          email: form.contact_email.trim(),
        });
      }
      setScheduleSlots(
        Array.from({ length: DEFAULT_MAX_DAILY_SESSIONS }, (_, idx) => createDefaultSessionSlot(idx))
      );
      emitSync(['listings', 'profile']);
      onListingCreated?.({
        ...data.listing,
        max_daily_sessions: parsedDailyLimit,
        schedule_slots: sortedSlots,
        contact_phone: form.contact_phone.trim(),
        contact_email: form.contact_email.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Merge user's TEACH skills at top of dropdown, followed by catalog skills
  const teachSkillIds = new Set(teachSkills.map((s) => s.skill_id));
  const otherCatalogSkills = allSkills.filter((s) => !teachSkillIds.has(s.skill_id)).slice(0, 120);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 16 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 16 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-xl rounded-[2rem] bg-white dark:bg-[#141720] border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-500" />
                Offer a Skill Listing
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-gray-400">
                Publish a live service so learners can request instant or 48h trial sessions.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-gray-300 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-300 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {isGuest ? (
            <div className="py-8 text-center space-y-4">
              <p className="text-sm text-slate-600 dark:text-gray-300">
                Sign in to publish your skills and receive session requests from learners.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequireSignIn?.();
                }}
                className="px-7 py-3 rounded-full bg-[#111318] dark:bg-indigo-600 text-white text-sm font-bold cursor-pointer"
              >
                Sign In to Continue
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Skill Selection or Custom Skill */}
              <div>
                <div className="flex items-center justify-between mb-1.5 px-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400">
                    Skill Category *
                  </label>
                  <button
                    type="button"
                    onClick={() => setUseCustomSkill(!useCustomSkill)}
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    {useCustomSkill ? 'Choose from list' : '+ Type custom skill'}
                  </button>
                </div>

                {useCustomSkill ? (
                  <input
                    type="text"
                    required
                    value={form.custom_skill_name}
                    onChange={(e) => setForm({ ...form, custom_skill_name: e.target.value })}
                    placeholder="e.g. Next.js App Router, Fingerstyle Guitar..."
                    className="w-full px-5 py-3.5 rounded-full bg-[#f4f4f1] dark:bg-white/[0.05] text-sm font-medium text-slate-900 dark:text-white outline-none"
                  />
                ) : (
                  <select
                    required
                    value={form.skill_id}
                    onChange={(e) => setForm({ ...form, skill_id: e.target.value })}
                    className="w-full px-5 py-3.5 rounded-full bg-[#f4f4f1] dark:bg-[#0d101d] text-sm font-bold text-slate-900 dark:text-white outline-none"
                  >
                    <option value="">Select a skill...</option>
                    {teachSkills.length > 0 && (
                      <optgroup label="Your Teaching Expertise">
                        {teachSkills.map((s) => (
                          <option key={s.skill_id} value={s.skill_id}>
                            {s.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="All Approved Skills">
                      {otherCatalogSkills.map((s) => (
                        <option key={s.skill_id} value={s.skill_id}>
                          {s.name}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                )}
              </div>

              {/* Listing Title */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 ml-2">
                  Listing Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. 1-on-1 React & Tailwind Dashboard Mentorship"
                  className="w-full px-5 py-3.5 rounded-full bg-[#f4f4f1] dark:bg-white/[0.05] text-sm font-medium text-slate-900 dark:text-white outline-none"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 ml-2">
                  What Learners Will Achieve *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe your teaching approach, tools covered, and session format..."
                  className="w-full px-5 py-3.5 rounded-3xl bg-[#f4f4f1] dark:bg-white/[0.05] text-sm font-medium text-slate-900 dark:text-white outline-none resize-none"
                />
              </div>

              {/* Pricing Type & Price */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 ml-2">
                    Pricing Model
                  </label>
                  <select
                    value={form.pricing_type}
                    onChange={(e) => setForm({ ...form, pricing_type: e.target.value })}
                    className="w-full px-5 py-3.5 rounded-full bg-[#f4f4f1] dark:bg-[#0d101d] text-sm font-bold text-slate-900 dark:text-white outline-none"
                  >
                    <option value="PER_HOUR">Per Hour (/hr)</option>
                    <option value="PER_SESSION">Per Session (/session)</option>
                    <option value="PER_DAY">Per Day (/day)</option>
                    <option value="FIXED">Fixed Package</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 ml-2">
                    Amount in ₹ (0 = Free Swap)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-5 py-3.5 rounded-full bg-[#f4f4f1] dark:bg-white/[0.05] text-sm font-bold text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              {/* User-Controlled Daily Session Cap */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 ml-2">
                  Max Sessions Per Day (0 = Unlimited)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {[1, 2, 3, 5, 0].map((preset) => {
                    const active = Number(form.max_daily_sessions) === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleDailyLimitChange(preset)}
                        className={`px-3.5 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
                          active
                            ? 'bg-[#111318] text-white dark:bg-indigo-600'
                            : 'bg-[#f4f4f1] dark:bg-white/[0.06] text-slate-700 dark:text-gray-200 hover:bg-slate-200'
                        }`}
                      >
                        {preset === 0 ? 'Unlimited' : `${preset}/day`}
                      </button>
                    );
                  })}
                  <input
                    type="number"
                    min="0"
                    max="25"
                    value={form.max_daily_sessions}
                    onChange={(e) => handleDailyLimitChange(e.target.value)}
                    className="w-24 px-3.5 py-2 rounded-full bg-[#f4f4f1] dark:bg-white/[0.05] text-xs font-bold text-slate-900 dark:text-white outline-none"
                    placeholder="Custom"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-gray-400 mt-1.5 ml-2">
                  Auto-delists for the day once this limit is hit (set 0 for unlimited).
                </p>
              </div>

              {/* Per-Session Schedule Builder (Asks schedule for each session) */}
              <div className="rounded-2xl bg-[#f8f8f6] dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      {Number(form.max_daily_sessions) >= 2
                        ? `Schedule for Each Session (${scheduleSlots.length} Sessions)`
                        : 'Session Schedule (Date & Time)'}
                    </label>
                    <p className="text-[11px] text-slate-500 dark:text-gray-400 mt-0.5">
                      Set the date and time for each session. Appears on your Home & Bookings timetable and lets learners pick directly.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddExtraSessionSlot}
                    className="px-3 py-1.5 rounded-full bg-[#111318] dark:bg-indigo-600 text-white text-[11px] font-extrabold shrink-0 cursor-pointer hover:opacity-90"
                  >
                    + Add Slot
                  </button>
                </div>

                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {scheduleSlots.map((slot, idx) => {
                    const minRequired = Math.min(Math.max(0, Number(form.max_daily_sessions) || 0), 12);
                    const canRemove = Number(form.max_daily_sessions) === 0 || scheduleSlots.length > minRequired;

                    return (
                      <div
                        key={slot.id}
                        className="rounded-xl bg-white dark:bg-[#0d101d] border border-slate-200/70 dark:border-white/10 p-2.5 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-extrabold text-indigo-600 dark:text-indigo-300 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            Session {idx + 1}
                          </span>
                          {canRemove && scheduleSlots.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveScheduleSlot(slot.id)}
                              className="text-slate-400 hover:text-rose-500 cursor-pointer"
                              title="Remove session slot"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="date"
                            required={minRequired >= 2}
                            min={getLocalDateKey(new Date())}
                            value={slot.date}
                            onChange={(e) => handleUpdateSessionSlot(slot.id, 'date', e.target.value)}
                            className="px-3 py-2 rounded-lg bg-[#f4f4f1] dark:bg-white/[0.06] text-xs font-bold text-slate-900 dark:text-white outline-none"
                          />
                          <input
                            type="time"
                            required={minRequired >= 2}
                            value={slot.start_time}
                            onChange={(e) => handleUpdateSessionSlot(slot.id, 'start_time', e.target.value)}
                            className="px-3 py-2 rounded-lg bg-[#f4f4f1] dark:bg-white/[0.06] text-xs font-bold text-slate-900 dark:text-white outline-none"
                          />
                          <input
                            type="time"
                            required={minRequired >= 2}
                            value={slot.end_time}
                            onChange={(e) => handleUpdateSessionSlot(slot.id, 'end_time', e.target.value)}
                            className="px-3 py-2 rounded-lg bg-[#f4f4f1] dark:bg-white/[0.06] text-xs font-bold text-slate-900 dark:text-white outline-none"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mentor Contact Details (Phone Mandatory, Email Optional/Temporary) */}
              <div className="rounded-2xl bg-[#f8f8f6] dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 p-4 space-y-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Your Contact Details
                  </label>
                  <p className="text-[11px] text-slate-500 dark:text-gray-400 mt-0.5">
                    Shared with booked students to coordinate your session. Phone number is mandatory.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 ml-1">
                      Phone Number *
                    </label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        value={form.contact_phone}
                        onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                        placeholder="e.g. +91 98765 43210"
                        className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#0d101d] border border-slate-200/70 dark:border-white/10 text-xs font-bold text-slate-900 dark:text-white outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 ml-1">
                      Email (Optional / Temporary)
                    </label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={form.contact_email}
                        onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
                        placeholder="Optional contact email"
                        className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#0d101d] border border-slate-200/70 dark:border-white/10 text-xs font-medium text-slate-900 dark:text-white outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Optional 48-Hour Trial Toggle */}
              <label className="flex items-center justify-between p-4 rounded-2xl bg-[#e2e3f8]/60 dark:bg-indigo-500/10 border border-indigo-500/15 cursor-pointer">
                <div>
                  <span className="text-sm font-extrabold text-slate-900 dark:text-white block">
                    Enable Optional 48-Hour Trial
                  </span>
                  <span className="text-xs text-slate-600 dark:text-gray-400">
                    Lets learners evaluate fit during a 48h window before full commitment.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={form.trial_available}
                  onChange={(e) => setForm({ ...form, trial_available: e.target.checked })}
                  className="w-5 h-5 accent-indigo-600 rounded cursor-pointer"
                />
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-3 rounded-full text-sm font-bold text-slate-600 dark:text-gray-400 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-8 py-3 rounded-full bg-[#111318] dark:bg-indigo-600 text-white text-sm font-extrabold shadow-lg flex items-center gap-2 cursor-pointer"
                >
                  {submitting ? <Loader size={16} color="#fff" /> : <Check className="w-4 h-4" />}
                  Publish Listing
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ==========================================
// 2. LISTING DETAIL & BOOKING REQUEST MODAL
// ==========================================
export function ListingBookingModal({
  listing,
  todaySessionsCount = 0,
  existingBookings = [],
  onClose,
  user,
  localUserId,
  onBookingCreated,
  onRequireSignIn,
}) {
  const [bookingType, setBookingType] = useState('INSTANT');
  const [startTime, setStartTime] = useState('');
  const [notes, setNotes] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [studentEmail, setStudentEmail] = useState(user?.email || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (listing) {
      setBookingType(listing.trial_available ? 'TRIAL' : 'INSTANT');
      setError('');
      setNotes('');
      const slots = getListingSchedule(listing);
      if (slots.length > 0 && slots[0]?.date && slots[0]?.start_time) {
        setStartTime(`${slots[0].date}T${String(slots[0].start_time).slice(0, 5)}`);
      } else {
        setStartTime('');
      }
      if (user?.email && !studentEmail) {
        setStudentEmail(user.email);
      }
    }
  }, [listing, user]);

  if (!listing) return null;

  const isGuest = Boolean(user?.isGuest || !user);
  const isOwnListing = Boolean(localUserId && listing.provider_id === localUserId);
  const maxDailySessions = getListingDailyLimit(listing);
  const usedToday = Math.max(Number(listing.today_sessions_count || 0), Number(todaySessionsCount || 0));
  const dailyLimitReached = maxDailySessions > 0 && usedToday >= maxDailySessions;
  const avatarSrc = resolveAvatarSrc(listing.provider_avatar);
  const scheduleSlots = getListingSchedule(listing);
  const hasFixedSchedule = scheduleSlots.length > 0;
  const availability = Array.isArray(listing.availability) ? listing.availability : [];

  const handleBook = async (e) => {
    e.preventDefault();
    if (isGuest) {
      onClose();
      onRequireSignIn?.();
      return;
    }
    if (isOwnListing) return;
    if (dailyLimitReached) {
      setError(`Daily session limit reached (${maxDailySessions}/${maxDailySessions} sessions today). Please try again tomorrow.`);
      return;
    }
    if (hasFixedSchedule && !startTime) {
      setError('This listing has a fixed schedule. Please select one of the mentor’s scheduled slots above.');
      return;
    }
    if (!isValidPhone(studentPhone)) {
      setError('Please enter a valid phone number (at least 10 digits) so the mentor can reach you.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const token = await user.getIdToken();
      const startIso = startTime ? new Date(startTime).toISOString() : null;
      let matchedSlotEndIso = null;
      if (startTime && scheduleSlots.length > 0) {
        const [dPart, tPart] = String(startTime).split('T');
        const matched = scheduleSlots.find(
          (s) => s.date === dPart && String(s.start_time || '').slice(0, 5) === String(tPart || '').slice(0, 5)
        );
        if (matched?.end_time) {
          const endDt = new Date(`${matched.date}T${String(matched.end_time).slice(0, 5)}:00`);
          if (!Number.isNaN(endDt.getTime())) {
            matchedSlotEndIso = endDt.toISOString();
          }
        }
      }

      const res = await fetch(`${BACKEND_URL}/api/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          listing_id: listing.listing_id,
          booking_type: bookingType,
          start_time: startIso,
          learner_notes: encodeMetaTag(notes, {
            phone: studentPhone.trim(),
            email: studentEmail.trim() || '',
            ...(startIso ? { slotStart: startIso } : {}),
            ...(matchedSlotEndIso ? { slotEnd: matchedSlotEndIso } : {}),
          }),
          learner_phone: studentPhone.trim(),
          learner_email: studentEmail.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Could not send booking request');
      }

      if (data.booking?.booking_id) {
        saveStoredBookingContact(data.booking.booking_id, {
          phone: studentPhone.trim(),
          email: studentEmail.trim(),
        });
      }
      emitSync(['bookings', 'notifications', 'listings']);
      onBookingCreated?.(data.booking);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 16 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 16 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-2xl rounded-[2rem] bg-white dark:bg-[#141720] border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-2xl space-y-6 max-h-[92vh] overflow-y-auto"
        >
          {/* Top Bar */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-16 h-16 rounded-2xl bg-[#d9ebf4] dark:bg-indigo-500/20 p-1.5 overflow-hidden shrink-0">
                {avatarSrc && <img src={avatarSrc} alt={listing.provider_name} className="w-full h-full object-contain" />}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                    {listing.skill_name}
                  </span>
                  {listing.trial_available && (
                    <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-teal-500/15 text-teal-700 dark:text-teal-300">
                      48h Trial Eligible
                    </span>
                  )}
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white mt-1">
                  {listing.title}
                </h3>
                <p className="text-xs font-semibold text-slate-500 dark:text-gray-400 flex flex-wrap items-center gap-2 mt-0.5">
                  <span>by {listing.provider_name}</span>
                  {listing.provider_city && (
                    <span className="inline-flex items-center gap-0.5">
                      · <MapPin className="w-3 h-3" /> {listing.provider_city}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold">
                    · <Star className="w-3 h-3 fill-amber-400" /> {Number(listing.teaching_rating || 4.9).toFixed(1)}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-gray-300 shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Description */}
          <div className="p-4 rounded-2xl bg-[#f8f8f6] dark:bg-white/[0.04] text-sm text-slate-700 dark:text-gray-300 leading-relaxed">
            {stripMetaTag(listing.description)}
          </div>

          {/* Listing Scheduled Slots Summary */}
          {scheduleSlots.length > 0 && (
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-500" /> Scheduled Skill Sessions
              </h4>
              <div className="flex flex-wrap gap-2">
                {scheduleSlots.map((slot) => (
                  <span
                    key={slot.id}
                    className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#d9ebf4]/80 dark:bg-sky-500/15 text-slate-800 dark:text-sky-200"
                  >
                    {new Date(`${slot.date}T00:00:00`).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} · {formatTime12h(slot.start_time)}–{formatTime12h(slot.end_time)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-300 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {/* Self-Booking Restriction Guard (BR-02) */}
          {isOwnListing ? (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 shrink-0" />
              This is your own service listing. Learners see the booking form here.
            </div>
          ) : (
            <form onSubmit={handleBook} className="space-y-4 pt-1 border-t border-slate-100 dark:border-white/10">
              {/* Booking Mode Selector: INSTANT vs 48h TRIAL */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-2">
                  Choose Booking Arrangement
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setBookingType('INSTANT')}
                    className={`p-4 rounded-2xl border-2 text-left transition cursor-pointer ${
                      bookingType === 'INSTANT'
                        ? 'border-[#111318] dark:border-indigo-500 bg-[#f4f4f1] dark:bg-indigo-500/10'
                        : 'border-slate-200/80 dark:border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between font-extrabold text-sm text-slate-950 dark:text-white">
                      <span className="flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-indigo-500" /> Standard Session
                      </span>
                      <span>
                        {Number(listing.price) === 0
                          ? 'Free'
                          : `₹${Number(listing.price).toFixed(0)}${formatPricingUnit(listing.pricing_type)}`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-gray-400 mt-1">
                      Direct session request settled via UPI or Cash.
                    </p>
                  </button>

                  {listing.trial_available && (
                    <button
                      type="button"
                      onClick={() => setBookingType('TRIAL')}
                      className={`p-4 rounded-2xl border-2 text-left transition cursor-pointer ${
                        bookingType === 'TRIAL'
                          ? 'border-teal-500 bg-teal-500/10'
                          : 'border-slate-200/80 dark:border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between font-extrabold text-sm text-slate-950 dark:text-white">
                        <span className="flex items-center gap-1.5">
                          <Award className="w-4 h-4 text-teal-500" /> 48-Hour Trial
                        </span>
                        <span className="text-teal-600 dark:text-teal-300">48h Eval</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-gray-400 mt-1">
                        Test learning compatibility for 48h before committing.
                      </p>
                    </button>
                  )}
                </div>
              </div>

              {/* Interactive 7-Day Slot Timetable */}
              <BookingSlotTimetable
                scheduleSlots={scheduleSlots}
                availability={availability}
                existingBookings={existingBookings}
                listingId={listing.listing_id}
                maxDailySessions={maxDailySessions}
                selectedValue={startTime}
                onSelectSlot={(val) => setStartTime(val)}
              />

              <div className={`grid grid-cols-1 ${hasFixedSchedule ? '' : 'sm:grid-cols-2'} gap-3`}>
                {!hasFixedSchedule && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 ml-2">
                      Or Custom Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-[#f4f4f1] dark:bg-white/[0.05] text-xs font-bold text-slate-900 dark:text-white outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 ml-2">
                    Note to Mentor
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="What topic would you like to start with?"
                    className="w-full px-4 py-3 rounded-2xl bg-[#f4f4f1] dark:bg-white/[0.05] text-xs font-medium text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              {/* Student Contact Details (Phone Mandatory, Email Optional/Temporary) */}
              <div className="rounded-2xl bg-[#f8f8f6] dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Your Contact Details
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">
                    Phone mandatory · Email optional
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={studentPhone}
                      onChange={(e) => setStudentPhone(e.target.value)}
                      placeholder="Your phone number *"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0d101d] border border-slate-200/70 dark:border-white/10 text-xs font-bold text-slate-900 dark:text-white outline-none"
                    />
                  </div>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={studentEmail}
                      onChange={(e) => setStudentEmail(e.target.value)}
                      placeholder="Email (optional / temporary)"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0d101d] border border-slate-200/70 dark:border-white/10 text-xs font-medium text-slate-900 dark:text-white outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <span className="text-xs text-slate-500 dark:text-gray-400 text-center sm:text-left">
                  {dailyLimitReached
                    ? `Daily limit reached (${maxDailySessions}/${maxDailySessions} today)`
                    : maxDailySessions === 0
                    ? 'Unlimited daily slots · Offline UPI / Cash'
                    : `${Math.max(0, maxDailySessions - usedToday)}/${maxDailySessions} sessions left today · Offline UPI / Cash`}
                </span>
                <button
                  type="submit"
                  disabled={submitting || dailyLimitReached}
                  className="w-full sm:w-auto justify-center px-7 py-3.5 rounded-full bg-[#111318] hover:bg-black dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-sm font-extrabold shadow-lg flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <Loader size={16} color="#fff" />
                  ) : (
                    <Calendar className="w-4 h-4" />
                  )}
                  {dailyLimitReached
                    ? 'Daily Limit Reached'
                    : isGuest
                    ? 'Sign In to Request'
                    : bookingType === 'TRIAL'
                    ? 'Start 48h Trial Request'
                    : 'Send Booking Request'}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ==========================================
// 3. POST-SESSION PAYMENT & TWO-WAY RATING MODAL (STAGE 3)
// ==========================================
export function PostSessionSettlementModal({
  booking,
  initialStep = 'payment', // 'payment' | 'review'
  onClose,
  user,
  onCompleted,
}) {
  const [step, setStep] = useState(initialStep);
  const [actualAmount, setActualAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (booking) {
      setActualAmount(String(Number(booking.expected_amount || 0)));
      setPaymentMethod(booking.payment_method || 'UPI');
      setRating(5);
      setComment('');
      setError('');
      // Jump straight to review if payment is already confirmed or if initialStep === 'review'
      if (initialStep === 'review' || booking.payment_status === 'CONFIRMED') {
        setStep('review');
      } else {
        setStep('payment');
      }
    }
  }, [booking, initialStep]);

  if (!booking) return null;

  const isTeacher = booking.role === 'TEACHER';
  const peerName = isTeacher ? booking.learner_name : booking.teacher_name;
  const peerAvatar = resolveAvatarSrc(isTeacher ? booking.learner_avatar : booking.teacher_avatar);
  const isPaymentConfirmed = booking.payment_status === 'CONFIRMED';

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${BACKEND_URL}/api/bookings/${booking.booking_id}/payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          actual_amount: Number(actualAmount || 0),
          payment_method: paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to record payment');
      }
      emitSync(['bookings', 'notifications', 'profile']);
      onCompleted?.('Offline payment recorded!');
      if (!booking.has_reviewed) {
        setStep('review');
      } else {
        onClose();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${BACKEND_URL}/api/bookings/${booking.booking_id}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rating, comment }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to submit review');
      }
      emitSync(['bookings', 'notifications', 'profile']);
      onCompleted?.(`Thank you! Your ${rating}★ review has been published.`);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 16 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 16 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg rounded-[1.75rem] sm:rounded-[2rem] bg-white dark:bg-[#141720] border border-slate-200 dark:border-white/10 p-5 sm:p-8 shadow-2xl space-y-5 max-h-[92dvh] overflow-y-auto my-auto"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#d9ebf4] dark:bg-indigo-500/20 p-1 overflow-hidden shrink-0">
                {peerAvatar && <img src={peerAvatar} alt={peerName} className="w-full h-full object-contain" />}
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                  Session Completed · {isTeacher ? 'Mentor Settlement' : 'Learner Settlement'}
                </span>
                <h3 className="text-lg font-extrabold text-slate-950 dark:text-white line-clamp-1">
                  {booking.listing_title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-gray-400">
                  with <span className="font-bold text-slate-700 dark:text-gray-200">{peerName}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-gray-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Step Switcher Pills */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-[#f4f4f1] dark:bg-white/5">
            <button
              type="button"
              onClick={() => setStep('payment')}
              className={`py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
                step === 'payment'
                  ? 'bg-[#111318] text-white dark:bg-indigo-600'
                  : 'text-slate-600 dark:text-gray-400'
              }`}
            >
              1. {isTeacher ? 'Confirm Receipt' : 'Log Payment'} {isPaymentConfirmed ? '✓' : ''}
            </button>
            <button
              type="button"
              onClick={() => setStep('review')}
              className={`py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
                step === 'review'
                  ? 'bg-[#111318] text-white dark:bg-indigo-600'
                  : 'text-slate-600 dark:text-gray-400'
              }`}
            >
              2. Rate {isTeacher ? 'Learner' : 'Mentor'} {booking.has_reviewed ? '✓' : ''}
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-300 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {/* STEP 1: OFFLINE UPI / CASH PAYMENT LOG */}
          {step === 'payment' && (
            <form onSubmit={handleConfirmPayment} className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-[#f8f8f6] dark:bg-white/[0.04] flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-gray-400 font-semibold">Expected Session Fee</span>
                <span className="text-base font-extrabold text-slate-950 dark:text-white">
                  {Number(booking.expected_amount) === 0
                    ? '₹0 (Peer Exchange)'
                    : `₹${Number(booking.expected_amount).toFixed(0)}`}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 ml-2">
                  {isTeacher ? 'Actual Amount Received (₹)' : 'Actual Amount Paid (₹)'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={actualAmount}
                  onChange={(e) => setActualAmount(e.target.value)}
                  className="w-full px-5 py-3.5 rounded-full bg-[#f4f4f1] dark:bg-white/[0.05] text-sm font-extrabold text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 ml-2">
                  Settlement Method (Zero Gateway Fee)
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {['UPI', 'CASH', 'OTHER'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`py-2.5 rounded-2xl text-xs font-extrabold border-2 transition cursor-pointer ${
                        paymentMethod === m
                          ? 'border-teal-500 bg-teal-500/15 text-slate-950 dark:text-white'
                          : 'border-slate-200 dark:border-white/10 text-slate-500'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-full bg-teal-400 hover:bg-teal-300 text-slate-950 text-sm font-extrabold shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting ? <Loader size={16} color="#090a0f" /> : <Check className="w-4 h-4" />}
                {isTeacher ? 'Confirm Payment Received' : 'Confirm Payment Sent'}
              </button>
            </form>
          )}

          {/* STEP 2: TWO-WAY RATING & REVIEW */}
          {step === 'review' && (
            booking.has_reviewed ? (
              <div className="py-8 text-center space-y-2">
                <Check className="w-10 h-10 mx-auto text-emerald-500" />
                <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                  You have already submitted your review for {peerName}!
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div className="text-center space-y-2 py-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    How was your experience {isTeacher ? 'mentoring' : 'learning from'} {peerName}?
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setRating(num)}
                        className="p-1.5 transition hover:scale-110 cursor-pointer"
                      >
                        <Star
                          className={`w-8 h-8 ${
                            num <= rating
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-300 dark:text-gray-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 ml-2">
                    Public Feedback (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={
                      isTeacher
                        ? 'Share how engaged and prepared the learner was...'
                        : 'Share what you learned and how helpful the mentor was...'
                    }
                    className="w-full px-5 py-3.5 rounded-3xl bg-[#f4f4f1] dark:bg-white/[0.05] text-sm font-medium text-slate-900 dark:text-white outline-none resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-full bg-[#111318] hover:bg-black dark:bg-indigo-600 text-white text-sm font-extrabold shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submitting ? <Loader size={16} color="#fff" /> : <Star className="w-4 h-4 fill-amber-400 text-amber-400" />}
                  Submit {rating}-Star Review
                </button>
              </form>
            )
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}