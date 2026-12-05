import React, { useState, useEffect } from 'react';
import {
  X, MapPin, Star, Award, Clock, Briefcase, GraduationCap,
  ShieldCheck, Flag, ArrowUpRight, User
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Loader from '../ui/Loader.jsx';
import { resolveAvatarSrc } from '../utils/profileAvatars.js';
import { formatPricingUnit } from './MarketplaceModals.jsx';
import { getListingSchedule, formatTime12h } from '../utils/listingLimits.js';
import { useRealtimeSync } from '../utils/useRealtimeSync.js';

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:10000';
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function PublicMentorDrawer({
  mentorId,
  fallbackMentor = null,
  onClose,
  onSelectListing,
  onReportUser,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadPublicProfile = async ({ silent = false } = {}) => {
    if (!mentorId) {
      setData(null);
      return;
    }
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/users/${mentorId}/public-profile`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      if (!silent) console.warn('Public profile fetch skipped:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadPublicProfile();
  }, [mentorId]);

  useRealtimeSync(() => loadPublicProfile({ silent: true }), {
    topics: ['profile', 'listings', 'bookings'],
    intervalMs: 10000,
    enabled: Boolean(mentorId),
  });

  if (!mentorId) return null;

  const profile = data?.profile || fallbackMentor || {};
  const teachSkills = data?.teachSkills || [];
  const learnSkills = data?.learnSkills || [];
  const availability = data?.availability || [];
  const listings = data?.listings || [];
  const reviews = data?.reviews || [];
  const avatarSrc = resolveAvatarSrc(profile.profile_image_url);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end"
        onClick={onClose}
      >
        <motion.aside
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-lg md:max-w-xl h-[100dvh] bg-white dark:bg-[#141720] border-l border-slate-200 dark:border-white/10 p-5 sm:p-8 overflow-y-auto shadow-2xl space-y-6"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <ShieldCheck className="w-4 h-4" /> Verified Dual-Role Profile
            </span>
            <div className="flex items-center gap-2">
              {onReportUser && (
                <button
                  type="button"
                  onClick={() =>
                    onReportUser({
                      reported_user_id: mentorId,
                      label: profile.full_name || 'Mentor Profile',
                    })
                  }
                  className="p-2 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                  title="Report User"
                >
                  <Flag className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-gray-300 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {loading && !data ? (
            <div className="py-24 flex justify-center">
              <Loader size={38} />
            </div>
          ) : (
            <>
              {/* Mentor Identity Header */}
              <div className="flex items-start gap-4">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-[#d9ebf4] dark:bg-indigo-500/20 p-2 overflow-hidden shrink-0">
                  {avatarSrc ? (
                    <img src={avatarSrc} alt={profile.full_name} className="w-full h-full object-contain" />
                  ) : (
                    <User className="w-10 h-10 m-auto text-indigo-600" />
                  )}
                </div>

                <div className="space-y-1 min-w-0">
                  <h2 className="text-2xl font-extrabold text-slate-950 dark:text-white truncate">
                    {profile.full_name || 'Peer Mentor'}
                  </h2>
                  {profile.username && (
                    <p className="text-xs font-bold text-indigo-600 dark:text-indigo-300">
                      @{profile.username}
                    </p>
                  )}
                  {profile.city && (
                    <p className="text-xs font-semibold text-slate-500 dark:text-gray-400 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {profile.city}
                    </p>
                  )}
                </div>
              </div>

              {profile.bio && (
                <p className="text-sm text-slate-600 dark:text-gray-300 leading-relaxed bg-[#f8f8f6] dark:bg-white/[0.04] p-4 rounded-2xl">
                  {profile.bio}
                </p>
              )}

              {/* Two-Way Reputation Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-[#e2e3f8]/70 dark:bg-indigo-500/15">
                  <div className="flex items-center gap-1.5 text-lg font-extrabold text-slate-950 dark:text-white">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    {Number(profile.teaching_rating || 0).toFixed(2)}
                  </div>
                  <p className="text-xs font-semibold text-slate-600 dark:text-gray-300">
                    Mentor Rating ({profile.teaching_review_count || 0} reviews)
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#d9ebf4]/70 dark:bg-sky-500/15">
                  <div className="flex items-center gap-1.5 text-lg font-extrabold text-slate-950 dark:text-white">
                    <Award className="w-4 h-4 text-emerald-500" />
                    {Number(profile.learning_rating || 0).toFixed(2)}
                  </div>
                  <p className="text-xs font-semibold text-slate-600 dark:text-gray-300">
                    Learner Rating ({profile.learning_review_count || 0} reviews)
                  </p>
                </div>
              </div>

              {/* Dual-Role Skills */}
              {(teachSkills.length > 0 || learnSkills.length > 0) && (
                <div className="space-y-3">
                  {teachSkills.length > 0 && (
                    <div>
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-2">
                        <Briefcase className="w-3.5 h-3.5 text-indigo-500" /> Teaches
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {teachSkills.map((s) => (
                          <span
                            key={s.id}
                            className="px-3 py-1 rounded-full text-xs font-bold bg-[#111318] text-white dark:bg-indigo-600"
                          >
                            {s.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {learnSkills.length > 0 && (
                    <div>
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-2">
                        <GraduationCap className="w-3.5 h-3.5 text-teal-500" /> Learning
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {learnSkills.map((s) => (
                          <span
                            key={s.id}
                            className="px-3 py-1 rounded-full text-xs font-bold bg-teal-500/15 text-teal-800 dark:text-teal-300"
                          >
                            {s.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Active Service Listings by this Mentor */}
              {listings.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Active Service Listings & Schedules ({listings.length})
                  </h3>
                  {listings.map((lst) => {
                    const slots = getListingSchedule(lst);
                    return (
                      <div
                        key={lst.listing_id}
                        onClick={() => {
                          onClose();
                          onSelectListing?.({
                            ...lst,
                            provider_name: profile.full_name,
                            provider_city: profile.city,
                            provider_avatar: profile.profile_image_url,
                            teaching_rating: profile.teaching_rating,
                            availability,
                          });
                        }}
                        className="p-4 rounded-2xl bg-[#ebe3f8]/60 dark:bg-indigo-500/15 hover:brightness-95 transition flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0 space-y-1">
                          <h4 className="text-sm font-extrabold text-slate-950 dark:text-white truncate">
                            {lst.title}
                          </h4>
                          <p className="text-xs text-slate-600 dark:text-gray-300">
                            {Number(lst.price) === 0
                              ? 'Peer Exchange'
                              : `₹${Number(lst.price).toFixed(0)}${formatPricingUnit(lst.pricing_type)}`}
                            {lst.trial_available ? ' · 48h Trial' : ''}
                          </p>
                          {slots.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {slots.slice(0, 3).map((s) => (
                                <span
                                  key={s.id}
                                  className="px-2 py-0.5 rounded-full bg-white/80 dark:bg-white/10 text-[10px] font-bold text-slate-700 dark:text-gray-200"
                                >
                                  {new Date(`${s.date}T00:00:00`).toLocaleDateString([], { month: 'short', day: 'numeric' })} · {formatTime12h(s.start_time)}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <span className="w-8 h-8 rounded-full bg-[#111318] text-white flex items-center justify-center shrink-0">
                          <ArrowUpRight className="w-4 h-4" />
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Recent Reviews */}
              {reviews.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Recent Feedback ({reviews.length})
                  </h3>
                  {reviews.map((rev) => (
                    <div
                      key={rev.review_id}
                      className="p-3.5 rounded-2xl bg-[#f8f8f6] dark:bg-white/[0.04] space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-slate-900 dark:text-white">
                          {rev.reviewer_name}
                        </span>
                        <span className="font-bold text-amber-500">★ {rev.rating}/5</span>
                      </div>
                      {rev.comment && (
                        <p className="text-slate-600 dark:text-gray-300">“{rev.comment}”</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </motion.aside>
      </motion.div>
    </AnimatePresence>
  );
}