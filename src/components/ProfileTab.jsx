import React, { useState, useEffect, useMemo } from 'react';
import {
  User, MapPin, Award, BookOpen, Clock, Plus, Trash2,
  Check, Star, Sparkles, AlertCircle, Edit3, Camera,
  Briefcase, GraduationCap, ShieldCheck, Search, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import SpotlightCard from '../reactbits/SpotlightCard.jsx';
import StarBorder from '../reactbits/StarBorder.jsx';
import BlurText from '../reactbits/BlurText.jsx';
import Loader from '../ui/Loader.jsx';
import { useTheme } from '../ui/theme.jsx';
import { PROFILE_AVATARS, AVATAR_COLLECTIONS, resolveAvatarSrc } from '../utils/profileAvatars.js';

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:10000';

const PANEL =
  'rounded-[2rem] border border-indigo-900/10 bg-white/75 backdrop-blur-xl shadow-2xl shadow-indigo-300/40 dark:border-white/10 dark:bg-white/[0.035] dark:shadow-indigo-950/30';

const DAYS = [
  { value: 0, label: 'Sunday', short: 'Sun' },
  { value: 1, label: 'Monday', short: 'Mon' },
  { value: 2, label: 'Tuesday', short: 'Tue' },
  { value: 3, label: 'Wednesday', short: 'Wed' },
  { value: 4, label: 'Thursday', short: 'Thu' },
  { value: 5, label: 'Friday', short: 'Fri' },
  { value: 6, label: 'Saturday', short: 'Sat' },
];

export default function ProfileTab({ user, onSignInClick, onAvatarUpdated }) {
  const { isDark } = useTheme();
  const isGuest = Boolean(user?.isGuest);

  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState('overview'); // 'overview' | 'skills' | 'availability' | 'edit'
  const [savingProfile, setSavingProfile] = useState(false);
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [avatarCollection, setAvatarCollection] = useState('All');
  const [avatarSearch, setAvatarSearch] = useState('');
  const [bannerMsg, setBannerMsg] = useState({ type: '', text: '' });

  // Core profile & stats
  const [profile, setProfile] = useState({
    user_id: '',
    full_name: user?.displayName || '',
    username: '',
    bio: '',
    city: '',
    profile_image_url: 'svg:Afterclap.svg',
    email: user?.email || '',
    teaching_rating: 0,
    learning_rating: 0,
    teaching_review_count: 0,
    learning_review_count: 0,
  });

  const [stats, setStats] = useState({
    teaching_sessions: 0,
    learning_sessions: 0,
    completed_sessions: 0,
  });

  // Dual-role skills
  const [allSkills, setAllSkills] = useState([]);
  const [teachSkills, setTeachSkills] = useState([]);
  const [learnSkills, setLearnSkills] = useState([]);
  const [skillTarget, setSkillTarget] = useState('TEACH'); // 'TEACH' | 'LEARN'
  const [skillQuery, setSkillQuery] = useState('');
  const [addingSkill, setAddingSkill] = useState(false);

  // Weekly availability
  const [availability, setAvailability] = useState([]);
  const [newSlot, setNewSlot] = useState({
    day_of_week: 1,
    start_time: '18:00',
    end_time: '20:00',
  });
  const [addingSlot, setAddingSlot] = useState(false);

  // Suggested peers & reviews (LinkedIn/Course-style right sidebar widgets)
  const [suggestedPeers, setSuggestedPeers] = useState([]);
  const [recentReviews, setRecentReviews] = useState([]);

  const getAuthHeaders = async () => {
    const idToken = await user.getIdToken();
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    };
  };

  useEffect(() => {
    if (isGuest || !user) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function loadProfileModule() {
      setLoading(true);
      try {
        const headers = await getAuthHeaders();
        const [profRes, skillsRes] = await Promise.all([
          fetch(`${BACKEND_URL}/api/profile/me`, { headers }),
          fetch(`${BACKEND_URL}/api/skills`),
        ]);

        if (profRes.ok && !cancelled) {
          const data = await profRes.json();
          if (data.profile) {
            setProfile(data.profile);
            onAvatarUpdated?.(data.profile.profile_image_url);
          }
          setStats(data.stats || { teaching_sessions: 0, learning_sessions: 0, completed_sessions: 0 });
          setTeachSkills(data.teachSkills || []);
          setLearnSkills(data.learnSkills || []);
          setAvailability(data.availability || []);
          setSuggestedPeers(data.suggestedPeers || []);
          setRecentReviews(data.recentReviews || []);
        }

        if (skillsRes.ok && !cancelled) {
          const sData = await skillsRes.json();
          setAllSkills(sData.skills || []);
        }
      } catch (err) {
        console.error('Failed to load profile module:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProfileModule();
    return () => {
      cancelled = true;
    };
  }, [user, isGuest]);

  const filteredSkillSuggestions = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    if (!q) return [];
    const activeIds = new Set(
      (skillTarget === 'TEACH' ? teachSkills : learnSkills).map((s) => s.skill_id)
    );
    return allSkills
      .filter((s) => !activeIds.has(s.skill_id) && s.name.toLowerCase().includes(q))
      .slice(0, 8);
  }, [skillQuery, allSkills, teachSkills, learnSkills, skillTarget]);

  const exactSkillExists = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    if (!q) return true;
    return allSkills.some((s) => s.name.toLowerCase() === q);
  }, [skillQuery, allSkills]);

  const filteredAvatars = useMemo(() => {
    const q = avatarSearch.trim().toLowerCase();
    return PROFILE_AVATARS.filter((av) => {
      const matchesCollection = avatarCollection === 'All' || av.collection === avatarCollection;
      const matchesQuery =
        !q || av.label.toLowerCase().includes(q) || av.collection.toLowerCase().includes(q);
      return matchesCollection && matchesQuery;
    });
  }, [avatarCollection, avatarSearch]);

  // Compute profile completeness percentage for the circular ring
  const completionPct = useMemo(() => {
    let score = 20; // Account created
    if (profile.full_name) score += 15;
    if (profile.username) score += 10;
    if (profile.city) score += 10;
    if (profile.bio?.trim()) score += 15;
    if (profile.profile_image_url?.startsWith('svg:')) score += 10;
    if (teachSkills.length > 0 || learnSkills.length > 0) score += 10;
    if (availability.length > 0) score += 10;
    return Math.min(100, score);
  }, [profile, teachSkills, learnSkills, availability]);

  const handleSaveProfile = async (e) => {
    if (e) e.preventDefault();
    setSavingProfile(true);
    setBannerMsg({ type: '', text: '' });
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${BACKEND_URL}/api/profile/me`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          full_name: profile.full_name,
          username: profile.username,
          city: profile.city,
          bio: profile.bio,
          profile_image_url: profile.profile_image_url,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Could not update profile');
      }
      setProfile((prev) => ({ ...prev, ...data.profile }));
      onAvatarUpdated?.(data.profile.profile_image_url);
      setBannerMsg({ type: 'success', text: 'Profile updated successfully.' });
      setSubTab('overview');
    } catch (err) {
      setBannerMsg({ type: 'error', text: err.message });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSelectCharacterAvatar = async (avatarId) => {
    setProfile((prev) => ({ ...prev, profile_image_url: avatarId }));
    onAvatarUpdated?.(avatarId);
    setAvatarPickerOpen(false);

    if (profile.full_name?.trim()) {
      try {
        const headers = await getAuthHeaders();
        await fetch(`${BACKEND_URL}/api/profile/me`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({
            full_name: profile.full_name,
            username: profile.username,
            city: profile.city,
            bio: profile.bio,
            profile_image_url: avatarId,
          }),
        });
        setBannerMsg({ type: 'success', text: 'Character avatar updated!' });
      } catch (err) {
        console.error('Avatar save failed:', err);
      }
    }
  };

  const handleAddSkill = async ({ skill_id, name }) => {
    const targetList = skillTarget === 'TEACH' ? teachSkills : learnSkills;
    if (targetList.length >= 5) {
      setBannerMsg({
        type: 'error',
        text: `You can list up to 5 ${skillTarget === 'TEACH' ? 'teaching' : 'learning'} skills.`,
      });
      return;
    }

    setAddingSkill(true);
    setBannerMsg({ type: '', text: '' });
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${BACKEND_URL}/api/profile/skills`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          skill_id: skill_id || null,
          name: name || null,
          skill_type: skillTarget,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Failed to add skill');

      const refreshRes = await fetch(`${BACKEND_URL}/api/profile/me`, { headers });
      if (refreshRes.ok) {
        const refreshed = await refreshRes.json();
        setTeachSkills(refreshed.teachSkills || []);
        setLearnSkills(refreshed.learnSkills || []);
      }
      setSkillQuery('');
    } catch (err) {
      setBannerMsg({ type: 'error', text: err.message });
    } finally {
      setAddingSkill(false);
    }
  };

  const handleRemoveSkill = async (userSkillRowId) => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${BACKEND_URL}/api/profile/skills/${userSkillRowId}`, {
        method: 'DELETE',
        headers,
      });
      if (res.ok) {
        setTeachSkills((prev) => prev.filter((s) => s.id !== userSkillRowId));
        setLearnSkills((prev) => prev.filter((s) => s.id !== userSkillRowId));
      }
    } catch (err) {
      console.error('Remove skill error:', err);
    }
  };

  const handleAddSlot = async (e) => {
    e.preventDefault();
    setAddingSlot(true);
    setBannerMsg({ type: '', text: '' });
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${BACKEND_URL}/api/profile/availability`, {
        method: 'POST',
        headers,
        body: JSON.stringify(newSlot),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Failed to add slot');

      setAvailability((prev) =>
        [...prev, data.slot].sort(
          (a, b) => a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time)
        )
      );
      setBannerMsg({ type: 'success', text: 'Availability slot added.' });
    } catch (err) {
      setBannerMsg({ type: 'error', text: err.message });
    } finally {
      setAddingSlot(false);
    }
  };

  const handleDeleteSlot = async (availabilityId) => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${BACKEND_URL}/api/profile/availability/${availabilityId}`, {
        method: 'DELETE',
        headers,
      });
      if (res.ok) {
        setAvailability((prev) => prev.filter((s) => s.availability_id !== availabilityId));
      }
    } catch (err) {
      console.error('Delete slot error:', err);
    }
  };

  if (isGuest || !user) {
    return (
      <div className={`${PANEL} max-w-2xl mx-auto p-10 md:p-14 text-center space-y-6`}>
        <div className="w-20 h-20 mx-auto rounded-3xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-300">
          <User className="w-10 h-10" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Sign in to customize your Profile
        </h2>
        <p className="text-slate-600 dark:text-gray-400 text-base max-w-md mx-auto">
          Choose your character avatar, showcase the skills you teach and want to learn, and set your weekly availability hours.
        </p>
        <StarBorder
          as="button"
          onClick={onSignInClick}
          radius={14}
          duration={5}
          color={isDark ? '#818cf8' : '#4f46e5'}
          theme={isDark ? 'dark' : 'light'}
          className="font-bold py-3.5 px-8"
        >
          Sign In / Create Account
        </StarBorder>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader size={40} />
      </div>
    );
  }

  const avatarSrc = resolveAvatarSrc(profile.profile_image_url, user?.photoURL);
  const subTabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'skills', label: `Skills (${teachSkills.length + learnSkills.length})` },
    { id: 'availability', label: `Availability (${availability.length})` },
    { id: 'edit', label: 'Edit Profile' },
  ];

  return (
    <div className="space-y-6">
      {/* Status Alert Banner */}
      <AnimatePresence>
        {bannerMsg.text && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`flex items-center justify-between px-5 py-3.5 rounded-2xl text-sm font-medium border ${
              bannerMsg.type === 'error'
                ? 'bg-red-500/10 border-red-500/25 text-red-600 dark:text-red-300'
                : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {bannerMsg.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <Check className="w-4 h-4" />}
              <span>{bannerMsg.text}</span>
            </div>
            <button onClick={() => setBannerMsg({ type: '', text: '' })} className="opacity-70 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2-Column LinkedIn + Course-Style Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ============================================================
            LEFT / MAIN COLUMN (8 cols on desktop)
           ============================================================ */}
        <div className="lg:col-span-8 space-y-6">
          {/* LinkedIn-Style Hero Banner + Overlapping Character Avatar Card */}
          <div className={`${PANEL} overflow-hidden`}>
            {/* Cover Banner */}
            <div className="h-36 sm:h-44 w-full relative bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 overflow-hidden">
              <div
                className="absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 20% 25%, rgba(255,255,255,0.6) 0%, transparent 45%), radial-gradient(circle at 80% 75%, rgba(255,255,255,0.45) 0%, transparent 50%)',
                }}
              />
              <button
                type="button"
                onClick={() => setAvatarPickerOpen(true)}
                className="absolute top-4 right-4 px-3.5 py-2 rounded-full bg-black/30 hover:bg-black/45 backdrop-blur-md text-white text-xs font-semibold flex items-center gap-1.5 border border-white/20 transition cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" /> Change Character
              </button>
            </div>

            {/* Profile Identity Section */}
            <div className="px-6 sm:px-8 pb-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between -mt-14 sm:-mt-16 mb-4 gap-4">
                {/* Overlapping Character Avatar */}
                <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-white dark:bg-[#0d101d] p-1.5 shadow-xl border border-indigo-900/10 dark:border-white/15 group">
                  <div className="w-full h-full rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 overflow-hidden flex items-center justify-center">
                    {avatarSrc ? (
                      <img src={avatarSrc} alt={profile.full_name} className="w-full h-full object-contain" />
                    ) : (
                      <User className="w-12 h-12 text-indigo-500" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setAvatarPickerOpen(true)}
                    title="Pick a character avatar"
                    className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg flex items-center justify-center border-2 border-white dark:border-[#0d101d] transition cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>

                {/* Primary CTA Buttons */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSubTab('edit')}
                    className="px-5 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold shadow-lg shadow-indigo-600/20 transition cursor-pointer"
                  >
                    Edit Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('availability')}
                    className="px-5 py-2.5 rounded-full border border-indigo-600/30 text-indigo-600 hover:bg-indigo-500/10 dark:border-indigo-400/30 dark:text-indigo-300 text-sm font-bold transition cursor-pointer"
                  >
                    + Add Availability
                  </button>
                </div>
              </div>

              {/* Name, Headline, City & Stats */}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    <BlurText text={profile.full_name || 'Gyaan2Gain Member'} delay={60} />
                  </h1>
                  {profile.username && (
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                      @{profile.username}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
                    <ShieldCheck className="w-3.5 h-3.5" /> Dual-Role Member
                  </span>
                </div>

                <p className="text-sm sm:text-base text-slate-600 dark:text-gray-300 mt-1.5 font-medium">
                  {teachSkills.length > 0
                    ? `Mentoring ${teachSkills.slice(0, 3).map((s) => s.name).join(' · ')}`
                    : 'Peer Mentor & Lifelong Learner on Gyaan2Gain'}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-500 dark:text-gray-400 mt-2.5">
                  {profile.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-indigo-500" /> {profile.city}
                    </span>
                  )}
                  <span>{teachSkills.length} Teaching Skills</span>
                  <span>·</span>
                  <span>{learnSkills.length} Learning Goals</span>
                  <span>·</span>
                  <span>{availability.length} Weekly Slots</span>
                </div>
              </div>

              {/* LinkedIn-Style Sub-Navigation Tabs */}
              <div className="flex items-center gap-6 border-t border-slate-900/10 dark:border-white/10 mt-6 pt-1 overflow-x-auto">
                {subTabs.map((t) => {
                  const active = subTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSubTab(t.id)}
                      className={`py-3 text-sm font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                        active
                          ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-300'
                          : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-gray-400 dark:hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ============================================================
              SUB-TAB 1: OVERVIEW (About + Dual-Role Skills + Availability + Reviews)
             ============================================================ */}
          {subTab === 'overview' && (
            <div className="space-y-6">
              {/* About Card */}
              <SpotlightCard
                className={`${PANEL} p-6 sm:p-8`}
                theme={isDark ? 'dark' : 'light'}
                spotlightColor={isDark ? '#818cf8' : '#6366f1'}
                intensity={0.15}
              >
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">About</h2>
                  <button
                    onClick={() => setSubTab('edit')}
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
                  >
                    Edit Bio
                  </button>
                </div>
                <p className="text-sm sm:text-base text-slate-600 dark:text-gray-300 leading-relaxed">
                  {profile.bio?.trim()
                    ? profile.bio
                    : 'No biography added yet. Tell potential learners and mentors about your background, teaching style, and what you want to master next!'}
                </p>
              </SpotlightCard>

              {/* Dual-Role Skills Showcase */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Teaching Expertise */}
                <SpotlightCard
                  className={`${PANEL} p-6`}
                  theme={isDark ? 'dark' : 'light'}
                  spotlightColor={isDark ? '#818cf8' : '#6366f1'}
                  intensity={0.18}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center">
                        <Briefcase className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-white text-base">Your Expertise</h3>
                        <p className="text-xs text-slate-500 dark:text-gray-400">Skills you teach</p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSkillTarget('TEACH');
                        setSubTab('skills');
                      }}
                      className="text-xs font-bold text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
                    >
                      Manage
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {teachSkills.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-gray-400">No teaching skills added yet.</p>
                    ) : (
                      teachSkills.map((s) => (
                        <span
                          key={s.id}
                          className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-700 border border-indigo-500/20 dark:bg-indigo-500/15 dark:text-indigo-200 dark:border-indigo-400/20"
                        >
                          {s.name}
                        </span>
                      ))
                    )}
                  </div>
                </SpotlightCard>

                {/* Learning Goals */}
                <SpotlightCard
                  className={`${PANEL} p-6`}
                  theme={isDark ? 'dark' : 'light'}
                  spotlightColor={isDark ? '#38bdf8' : '#0284c7'}
                  intensity={0.18}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 flex items-center justify-center">
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-white text-base">Learning Goals</h3>
                        <p className="text-xs text-slate-500 dark:text-gray-400">Skills you want to learn</p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSkillTarget('LEARN');
                        setSubTab('skills');
                      }}
                      className="text-xs font-bold text-sky-600 dark:text-sky-300 hover:underline cursor-pointer"
                    >
                      Manage
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {learnSkills.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-gray-400">No learning goals added yet.</p>
                    ) : (
                      learnSkills.map((s) => (
                        <span
                          key={s.id}
                          className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-sky-500/10 text-sky-700 border border-sky-500/20 dark:bg-sky-500/15 dark:text-sky-200 dark:border-sky-400/20"
                        >
                          {s.name}
                        </span>
                      ))
                    )}
                  </div>
                </SpotlightCard>
              </div>

              {/* Weekly Teaching Schedule Preview */}
              <div className={`${PANEL} p-6 sm:p-8`}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-5 h-5 text-emerald-500" />
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      Weekly Teaching Availability
                    </h3>
                  </div>
                  <button
                    onClick={() => setSubTab('availability')}
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
                  >
                    Edit Schedule →
                  </button>
                </div>

                {availability.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-gray-400">
                    No weekly slots configured yet. Add your free hours so learners can request sessions smoothly.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {availability.map((slot) => (
                      <div
                        key={slot.availability_id}
                        className="px-4 py-3 rounded-2xl border border-slate-900/10 bg-white/60 dark:border-white/10 dark:bg-white/[0.04] flex items-center justify-between"
                      >
                        <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                          {DAYS.find((d) => d.value === slot.day_of_week)?.short}
                        </span>
                        <span className="text-sm font-bold text-slate-800 dark:text-gray-200">
                          {slot.start_time} – {slot.end_time}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Two-Way Feedback */}
              {recentReviews.length > 0 && (
                <div className={`${PANEL} p-6 sm:p-8 space-y-4`}>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-indigo-500" /> Recent Reviews
                  </h3>
                  <div className="space-y-3">
                    {recentReviews.map((rev) => {
                      const revAvatar = resolveAvatarSrc(rev.reviewer_avatar);
                      return (
                        <div
                          key={rev.review_id}
                          className="p-4 rounded-2xl bg-white/60 dark:bg-white/[0.04] border border-slate-900/10 dark:border-white/10 flex items-start gap-3.5"
                        >
                          <div className="w-10 h-10 rounded-full bg-indigo-500/10 overflow-hidden shrink-0">
                            {revAvatar ? (
                              <img src={revAvatar} alt={rev.reviewer_name} className="w-full h-full object-contain" />
                            ) : (
                              <User className="w-5 h-5 m-auto text-indigo-500" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-bold text-slate-900 dark:text-white">
                                {rev.reviewer_name || 'Gyaan2Gain Peer'}
                              </p>
                              <span className="text-xs font-bold text-amber-500 flex items-center gap-1">
                                <Star className="w-3.5 h-3.5 fill-amber-400" /> {rev.rating}/5
                              </span>
                            </div>
                            {rev.comment && (
                              <p className="text-xs sm:text-sm text-slate-600 dark:text-gray-300 mt-1">
                                “{rev.comment}”
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================
              SUB-TAB 2: MANAGE DUAL-ROLE SKILLS (TEACH & LEARN)
             ============================================================ */}
          {subTab === 'skills' && (
            <div className={`${PANEL} p-6 sm:p-8 space-y-6`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                    Manage Dual-Role Skills
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-gray-400">
                    Add up to 5 skills you can teach and 5 skills you want to learn.
                  </p>
                </div>

                <div className="inline-flex rounded-full p-1 bg-slate-100 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setSkillTarget('TEACH')}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                      skillTarget === 'TEACH'
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-600 dark:text-gray-400'
                    }`}
                  >
                    Teaching ({teachSkills.length}/5)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSkillTarget('LEARN')}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                      skillTarget === 'LEARN'
                        ? 'bg-sky-500 text-white shadow'
                        : 'text-slate-600 dark:text-gray-400'
                    }`}
                  >
                    Learning ({learnSkills.length}/5)
                  </button>
                </div>
              </div>

              {/* Search & Custom Skill Creator */}
              <div className="space-y-3">
                <div className="relative">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400" />
                  <input
                    type="text"
                    value={skillQuery}
                    onChange={(e) => setSkillQuery(e.target.value)}
                    placeholder={`Search or create a skill for ${
                      skillTarget === 'TEACH' ? 'Your Expertise' : 'Learning Goals'
                    }...`}
                    className="w-full pl-12 pr-5 py-3.5 rounded-full bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>

                {skillQuery.trim() && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {filteredSkillSuggestions.map((s) => (
                      <button
                        key={s.skill_id}
                        type="button"
                        disabled={addingSkill}
                        onClick={() => handleAddSkill({ skill_id: s.skill_id })}
                        className="px-4 py-2 rounded-full text-xs font-bold bg-white hover:bg-indigo-50 border border-slate-200 text-slate-700 dark:bg-white/5 dark:border-white/10 dark:text-gray-200 dark:hover:bg-white/10 flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-indigo-500" /> {s.name}
                      </button>
                    ))}
                    {!exactSkillExists && (
                      <button
                        type="button"
                        disabled={addingSkill}
                        onClick={() => handleAddSkill({ name: skillQuery.trim() })}
                        className="px-4 py-2 rounded-full text-xs font-bold border-2 border-dashed border-indigo-400 text-indigo-600 dark:text-indigo-300 bg-indigo-500/5 hover:bg-indigo-500/15 flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Create “{skillQuery.trim()}”
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Active Skills Lists */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div className="space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                    Expertise You Teach ({teachSkills.length}/5)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {teachSkills.map((s) => (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold bg-indigo-600 text-white shadow-sm"
                      >
                        {s.name}
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(s.id)}
                          className="hover:text-red-200 cursor-pointer"
                          title="Remove skill"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-300">
                    Skills You Want to Learn ({learnSkills.length}/5)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {learnSkills.map((s) => (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold bg-sky-500 text-white shadow-sm"
                      >
                        {s.name}
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(s.id)}
                          className="hover:text-red-200 cursor-pointer"
                          title="Remove skill"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================
              SUB-TAB 3: WEEKLY AVAILABILITY SCHEDULER
             ============================================================ */}
          {subTab === 'availability' && (
            <div className={`${PANEL} p-6 sm:p-8 space-y-6`}>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Weekly Teaching Availability
                </h2>
                <p className="text-sm text-slate-500 dark:text-gray-400">
                  Set recurring weekly windows when learners can book instant or 48-hour trial sessions with you.
                </p>
              </div>

              <form onSubmit={handleAddSlot} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <select
                  value={newSlot.day_of_week}
                  onChange={(e) => setNewSlot({ ...newSlot, day_of_week: Number(e.target.value) })}
                  className="px-4 py-3 rounded-2xl bg-white dark:bg-[#0d101d] border border-slate-200 dark:border-white/10 text-sm font-semibold text-slate-900 dark:text-white outline-none"
                >
                  {DAYS.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>

                <input
                  type="time"
                  required
                  value={newSlot.start_time}
                  onChange={(e) => setNewSlot({ ...newSlot, start_time: e.target.value })}
                  className="px-4 py-3 rounded-2xl bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-sm font-semibold text-slate-900 dark:text-white outline-none"
                />

                <input
                  type="time"
                  required
                  value={newSlot.end_time}
                  onChange={(e) => setNewSlot({ ...newSlot, end_time: e.target.value })}
                  className="px-4 py-3 rounded-2xl bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-sm font-semibold text-slate-900 dark:text-white outline-none"
                />

                <button
                  type="submit"
                  disabled={addingSlot}
                  className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/20 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Slot
                </button>
              </form>

              <div className="space-y-2.5">
                {availability.length === 0 ? (
                  <div className="py-10 text-center rounded-2xl border border-dashed border-slate-300 dark:border-white/15 text-sm text-slate-500 dark:text-gray-400">
                    No availability windows added yet.
                  </div>
                ) : (
                  availability.map((slot) => (
                    <div
                      key={slot.availability_id}
                      className="flex items-center justify-between px-5 py-3.5 rounded-2xl bg-white/70 dark:bg-white/[0.04] border border-slate-900/10 dark:border-white/10"
                    >
                      <div className="flex items-center gap-4">
                        <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 w-28 text-center">
                          {DAYS.find((d) => d.value === slot.day_of_week)?.label}
                        </span>
                        <span className="text-sm font-bold text-slate-800 dark:text-gray-200">
                          {slot.start_time} – {slot.end_time}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteSlot(slot.availability_id)}
                        className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition cursor-pointer"
                        title="Delete slot"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ============================================================
              SUB-TAB 4: EDIT PROFILE & CHARACTER AVATAR
             ============================================================ */}
          {subTab === 'edit' && (
            <form onSubmit={handleSaveProfile} className={`${PANEL} p-6 sm:p-8 space-y-6`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Edit Profile Details</h2>
                  <p className="text-sm text-slate-500 dark:text-gray-400">
                    Update your public identity and pick the SVG character that best describes you.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAvatarPickerOpen(true)}
                  className="px-4 py-2 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-500/20 transition cursor-pointer"
                >
                  Choose Character SVG
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-2 ml-3">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={profile.full_name}
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                    className="w-full px-5 py-3.5 rounded-full bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-2 ml-3">
                    Username
                  </label>
                  <input
                    type="text"
                    value={profile.username}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''),
                      })
                    }
                    className="w-full px-5 py-3.5 rounded-full bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-2 ml-3">
                    City
                  </label>
                  <input
                    type="text"
                    value={profile.city}
                    onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                    placeholder="e.g. Panipat, Haryana"
                    className="w-full px-5 py-3.5 rounded-full bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-2 ml-3">
                    Biography
                  </label>
                  <textarea
                    rows={4}
                    value={profile.bio}
                    onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                    placeholder="Tell others what you can teach and what you're excited to learn..."
                    className="w-full px-5 py-4 rounded-3xl bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/30 resize-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSubTab('overview')}
                  className="px-6 py-3 rounded-full text-sm font-bold text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-8 py-3 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold shadow-lg shadow-indigo-600/25 flex items-center gap-2 transition cursor-pointer"
                >
                  {savingProfile ? <Loader size={16} color="#fff" /> : <Check className="w-4 h-4" />}
                  Save Changes
                </button>
              </div>
            </form>
          )}
        </div>

        {/* ============================================================
            RIGHT SIDEBAR (4 cols on desktop — Course-Style Profile Ring,
            Stats Bars & Peer Mentors Also Viewed)
           ============================================================ */}
        <div className="lg:col-span-4 space-y-6">
          {/* Course-Style "Your Profile" Ring & Activity Card */}
          <div className={`${PANEL} p-6 text-center space-y-5`}>
            <div className="flex items-center justify-between text-left">
              <span className="text-sm font-extrabold text-slate-900 dark:text-white">Your Profile</span>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-300">
                {completionPct}% Complete
              </span>
            </div>

            {/* Circular Progress Ring around Character Avatar */}
            <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-slate-200 dark:text-white/10"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke="url(#g2gRingGrad)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={276.46}
                  strokeDashoffset={276.46 - (276.46 * completionPct) / 100}
                />
                <defs>
                  <linearGradient id="g2gRingGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#4f46e5" />
                    <stop offset="100%" stopColor="#0ea5e9" />
                  </linearGradient>
                </defs>
              </svg>
              <div
                onClick={() => setAvatarPickerOpen(true)}
                className="absolute inset-2.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 overflow-hidden cursor-pointer border border-white dark:border-white/10"
                title="Click to switch character"
              >
                {avatarSrc ? (
                  <img src={avatarSrc} alt="Avatar" className="w-full h-full object-contain" />
                ) : (
                  <User className="w-10 h-10 m-auto text-indigo-500" />
                )}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {profile.full_name || 'Welcome Back'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-gray-400 mt-1">
                Continue your skill exchange journey
              </p>
            </div>

            {/* Two-Way Reputation Pills */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/15">
                <div className="flex items-center justify-center gap-1 text-indigo-600 dark:text-indigo-300 font-extrabold text-base">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  {profile.teaching_rating.toFixed(1)}
                </div>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-gray-400">
                  Mentor ({profile.teaching_review_count})
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-500/15">
                <div className="flex items-center justify-center gap-1 text-sky-600 dark:text-sky-300 font-extrabold text-base">
                  <Award className="w-4 h-4 text-emerald-500" />
                  {profile.learning_rating.toFixed(1)}
                </div>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-gray-400">
                  Learner ({profile.learning_review_count})
                </span>
              </div>
            </div>

            {/* Activity Bar Visual */}
            <div className="pt-2">
              <div className="flex items-end justify-center gap-3 h-20 px-4">
                {[
                  { label: 'Teach', val: Math.max(20, teachSkills.length * 20) },
                  { label: 'Learn', val: Math.max(20, learnSkills.length * 20) },
                  { label: 'Slots', val: Math.max(20, Math.min(100, availability.length * 25)) },
                  { label: 'Done', val: Math.max(20, Math.min(100, stats.completed_sessions * 20)) },
                ].map((bar) => (
                  <div key={bar.label} className="flex-1 flex flex-col items-center gap-1.5">
                    <div className="w-full h-14 rounded-xl bg-slate-100 dark:bg-white/5 flex items-end overflow-hidden p-1">
                      <div
                        className="w-full rounded-lg bg-gradient-to-t from-indigo-600 to-sky-400 transition-all duration-500"
                        style={{ height: `${bar.val}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 dark:text-gray-400">{bar.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* LinkedIn-Style "Peers & Mentors" Widget */}
          <div className={`${PANEL} p-6 space-y-4`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Peers & Mentors
              </h3>
              <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
                Community
              </span>
            </div>

            {suggestedPeers.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-gray-400">
                More peer profiles will appear here as members join.
              </p>
            ) : (
              <div className="space-y-3.5">
                {suggestedPeers.slice(0, 4).map((peer) => {
                  const peerAvatar = resolveAvatarSrc(peer.profile_image_url);
                  return (
                    <div key={peer.user_id} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-indigo-500/10 border border-indigo-500/20 overflow-hidden shrink-0 flex items-center justify-center">
                          {peerAvatar ? (
                            <img src={peerAvatar} alt={peer.full_name} className="w-full h-full object-contain" />
                          ) : (
                            <User className="w-4 h-4 text-indigo-500" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {peer.full_name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-gray-400 truncate">
                            {peer.primary_skill || peer.city || 'Skill Exchange Peer'}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 shrink-0">
                        ★ {Number(peer.teaching_rating || 0).toFixed(1)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================
          CHARACTER SVG AVATAR PICKER MODAL (All 95 Characters + Filter)
         ============================================================ */}
      <AnimatePresence>
        {avatarPickerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setAvatarPickerOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-[2rem] bg-white dark:bg-[#0d101d] border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between shrink-0">
                <div>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-indigo-500" />
                    Choose Your Character ({PROFILE_AVATARS.length})
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-gray-400">
                    Browse all {AVATAR_COLLECTIONS.length - 1} character packs and pick the one that best describes you.
                  </p>
                </div>
                <button
                  onClick={() => setAvatarPickerOpen(false)}
                  className="w-9 h-9 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-gray-300 hover:opacity-80 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Search + Collection Filter Pills */}
              <div className="space-y-3 shrink-0">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400" />
                  <input
                    type="text"
                    value={avatarSearch}
                    onChange={(e) => setAvatarSearch(e.target.value)}
                    placeholder="Filter characters (e.g. Funny Bunny, OSLO, Upstream, Guacamole)..."
                    className="w-full pl-11 pr-4 py-2.5 rounded-full bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>

                <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
                  {AVATAR_COLLECTIONS.map((col) => {
                    const active = avatarCollection === col;
                    return (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setAvatarCollection(col)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                          active
                            ? 'bg-indigo-600 text-white shadow'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/[0.06] dark:text-gray-300 dark:hover:bg-white/10'
                        }`}
                      >
                        {col}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable Avatar Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4 overflow-y-auto pr-1 custom-scrollbar">
                {filteredAvatars.map((av) => {
                  const selected = profile.profile_image_url === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => handleSelectCharacterAvatar(av.id)}
                      className={`group p-3 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 cursor-pointer ${
                        selected
                          ? 'border-indigo-600 bg-indigo-500/10 shadow-lg shadow-indigo-500/20 scale-[1.03]'
                          : 'border-slate-200/80 dark:border-white/10 hover:border-indigo-400 bg-slate-50/60 dark:bg-white/[0.03]'
                      }`}
                    >
                      <div className="w-20 h-20 rounded-xl overflow-hidden flex items-center justify-center">
                        <img
                          src={av.url}
                          alt={av.label}
                          loading="lazy"
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                        />
                      </div>
                      <span className="text-[11px] font-bold text-slate-700 dark:text-gray-300 text-center line-clamp-1">
                        {av.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}