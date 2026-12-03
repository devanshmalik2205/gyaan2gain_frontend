import React, { useState, useEffect } from 'react';
import {
  X, Sparkles, Clock, Check, Star, MapPin, ShieldCheck,
  Calendar, AlertCircle, Zap, Award
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Loader from '../ui/Loader.jsx';
import { resolveAvatarSrc } from '../utils/profileAvatars.js';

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
    trial_available: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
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
    setSubmitting(true);
    try {
      const token = await user.getIdToken();
      const payload = {
        skill_id: useCustomSkill ? null : form.skill_id,
        custom_skill_name: useCustomSkill ? form.custom_skill_name : null,
        title: form.title,
        description: form.description,
        pricing_type: form.pricing_type,
        price: Number(form.price || 0),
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

      onListingCreated?.(data.listing);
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
  onClose,
  user,
  localUserId,
  onBookingCreated,
  onRequireSignIn,
}) {
  const [bookingType, setBookingType] = useState('INSTANT');
  const [startTime, setStartTime] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (listing) {
      setBookingType(listing.trial_available ? 'TRIAL' : 'INSTANT');
      setError('');
      setNotes('');
    }
  }, [listing]);

  if (!listing) return null;

  const isGuest = Boolean(user?.isGuest || !user);
  const isOwnListing = Boolean(localUserId && listing.provider_id === localUserId);
  const avatarSrc = resolveAvatarSrc(listing.provider_avatar);
  const availability = Array.isArray(listing.availability) ? listing.availability : [];

  const handleBook = async (e) => {
    e.preventDefault();
    if (isGuest) {
      onClose();
      onRequireSignIn?.();
      return;
    }
    if (isOwnListing) return;

    setSubmitting(true);
    setError('');
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${BACKEND_URL}/api/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          listing_id: listing.listing_id,
          booking_type: bookingType,
          start_time: startTime ? new Date(startTime).toISOString() : null,
          learner_notes: notes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Could not send booking request');
      }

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
            {listing.description}
          </div>

          {/* Mentor Weekly Availability Slots */}
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-2 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-500" /> Mentor’s Weekly Teaching Windows
            </h4>
            {availability.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-gray-400">
                Flexible schedule — propose your preferred time below.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {availability.map((slot) => (
                  <span
                    key={slot.availability_id}
                    className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#d9ebf4]/80 dark:bg-sky-500/15 text-slate-800 dark:text-sky-200"
                  >
                    {DAYS_SHORT[slot.day_of_week]} · {slot.start_time} – {slot.end_time}
                  </span>
                ))}
              </div>
            )}
          </div>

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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 ml-2">
                    Preferred Date & Time (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#f4f4f1] dark:bg-white/[0.05] text-xs font-bold text-slate-900 dark:text-white outline-none"
                  />
                </div>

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

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-500 dark:text-gray-400">
                  Zero platform commission · Offline UPI / Cash
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-7 py-3.5 rounded-full bg-[#111318] hover:bg-black dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-sm font-extrabold shadow-lg flex items-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <Loader size={16} color="#fff" />
                  ) : (
                    <Calendar className="w-4 h-4" />
                  )}
                  {isGuest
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