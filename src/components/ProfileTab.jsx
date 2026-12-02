import React, { useState, useEffect, useMemo } from 'react';
import {
  User, MapPin, Award, BookOpen, Clock, Plus, Trash2,
  Check, Star, Sparkles, AlertCircle, Edit3, Camera,
  Briefcase, GraduationCap, ShieldCheck, Search, X,
  ArrowUpRight, CheckCircle2, Heart
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Loader from '../ui/Loader.jsx';
import { useTheme } from '../ui/theme.jsx';
import { PROFILE_AVATARS, AVATAR_COLLECTIONS, resolveAvatarSrc } from '../utils/profileAvatars.js';

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:10000';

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
  const [subTab, setSubTab] = useState('skills'); // 'skills' | 'availability' | 'reviews' | 'edit'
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

  // Suggested peers & reviews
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
      setSubTab('skills');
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
      <div className="rounded-[2rem] bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 max-w-2xl mx-auto p-10 md:p-14 text-center space-y-5 shadow-sm">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-[#e2e3f8] dark:bg-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-300">
          <User className="w-10 h-10" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Sign in to customize your Profile
        </h2>
        <p className="text-slate-600 dark:text-gray-400 text-base max-w-md mx-auto">
          Choose your character avatar, showcase the skills you teach and want to learn, and set your weekly availability hours.
        </p>
        <button
          type="button"
          onClick={onSignInClick}
          className="px-8 py-3.5 rounded-full bg-[#111318] dark:bg-indigo-600 text-white font-bold text-sm shadow-lg cursor-pointer"
        >
          Sign In / Create Account
        </button>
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
    { id: 'skills', label: `Skills (${teachSkills.length + learnSkills.length})` },
    { id: 'availability', label: `Availability (${availability.length})` },
    { id: 'reviews', label: `Reviews (${recentReviews.length})` },
    { id: 'edit', label: 'Edit Profile' },
  ];

  return (
    <div className="space-y-5">
      {/* Status Banner */}
      <AnimatePresence>
        {bannerMsg.text && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`flex items-center justify-between px-5 py-3.5 rounded-2xl text-sm font-semibold border ${
              bannerMsg.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-600 dark:bg-red-500/10 dark:border-red-500/25 dark:text-red-300'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/25 dark:text-emerald-300'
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

      {/* ============================================================
          2-COLUMN CREATOR PROFILE & WORKSPACE GRID (References #3 & #4)
         ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* LEFT COLUMN (5 cols): Creator Profile Card (Reference #4 Right Card) */}
        <div className="lg:col-span-5 rounded-[2rem] bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 p-6 sm:p-8 shadow-sm space-y-6">
          
          {/* Square Rounded Character Avatar with Verified Badge (Reference #4) */}
          <div className="flex items-start justify-between">
            <div className="relative">
              <div
                onClick={() => setAvatarPickerOpen(true)}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-[1.75rem] bg-[#d9ebf4] dark:bg-indigo-500/20 p-2 overflow-hidden cursor-pointer border border-slate-900/5 dark:border-white/10 group"
                title="Click to switch character SVG"
              >
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={profile.full_name}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <User className="w-12 h-12 m-auto text-indigo-600" />
                )}
              </div>
              {/* Verified Blue Check Badge */}
              <span className="absolute -top-1.5 -right-1.5 w-8 h-8 rounded-full bg-[#2563eb] text-white flex items-center justify-center shadow-md border-2 border-white dark:border-[#141720]">
                <Check className="w-4 h-4" strokeWidth={3} />
              </span>
            </div>

            <button
              type="button"
              onClick={() => setAvatarPickerOpen(true)}
              className="px-3.5 py-2 rounded-full bg-[#f4f4f1] hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-xs font-bold text-slate-700 dark:text-gray-200 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" /> Character
            </button>
          </div>

          {/* Bold Name, Handle & Bio (Reference #4) */}
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white tracking-tight">
              {profile.full_name || 'Gyaan2Gain Member'}
            </h1>
            <p className="text-sm font-medium text-slate-500 dark:text-gray-400">
              {teachSkills.length > 0 ? `${teachSkills[0].name} Mentor` : 'Peer Mentor & Learner'}{' '}
              {profile.username && (
                <span className="font-bold text-slate-900 dark:text-white">@{profile.username}</span>
              )}
              {profile.city && <span> · {profile.city}</span>}
            </p>
            <p className="text-sm text-slate-600 dark:text-gray-300 leading-relaxed pt-1">
              {profile.bio?.trim()
                ? profile.bio
                : 'Sharing practical skills and learning new crafts through 1-on-1 sessions and 48-hour trials.'}
            </p>
          </div>

          {/* Primary Action Pill Buttons (Reference #4) */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSubTab('edit')}
              className="py-3 px-4 rounded-2xl bg-[#2563eb] hover:bg-blue-600 text-white text-sm font-bold shadow-lg shadow-blue-600/20 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Edit3 className="w-4 h-4" /> Edit Profile
            </button>
            <button
              type="button"
              onClick={() => setSubTab('availability')}
              className="py-3 px-4 rounded-2xl bg-[#f4f4f1] hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-900 dark:text-white text-sm font-bold transition cursor-pointer"
            >
              Set Schedule
            </button>
          </div>

          {/* 3-Column Metrics Row (Reference #4: Teaching | Learning | Slots) */}
          <div className="grid grid-cols-3 divide-x divide-slate-200/80 dark:divide-white/10 pt-2 border-t border-slate-100 dark:border-white/10 text-center">
            <div className="px-2">
              <span className="text-[11px] font-semibold text-slate-400 block">Mentor Rating</span>
              <span className="text-xl font-extrabold text-slate-950 dark:text-white mt-0.5 block">
                {profile.teaching_rating > 0 ? profile.teaching_rating.toFixed(2) : '5.00'}
              </span>
            </div>
            <div className="px-2">
              <span className="text-[11px] font-semibold text-slate-400 block">Skills</span>
              <span className="text-xl font-extrabold text-slate-950 dark:text-white mt-0.5 block">
                {teachSkills.length + learnSkills.length}
              </span>
            </div>
            <div className="px-2">
              <span className="text-[11px] font-semibold text-slate-400 block">Weekly Slots</span>
              <span className="text-xl font-extrabold text-slate-950 dark:text-white mt-0.5 block">
                {availability.length}
              </span>
            </div>
          </div>

          {/* Stacked Pastel Skill & Trial Preview Cards (Reference #4 Bottom Cards) */}
          <div className="space-y-3 pt-1">
            <div
              onClick={() => setSubTab('skills')}
              className="rounded-3xl bg-[#ebe3f8] dark:bg-purple-500/15 p-5 cursor-pointer hover:scale-[1.01] transition-transform"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-slate-950 dark:text-white">
                    {teachSkills[0]?.name || 'Add Your First Teaching Skill'}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-gray-300 mt-0.5">
                    {teachSkills.length > 1
                      ? `Plus ${teachSkills.slice(1).map((s) => s.name).join(', ')}`
                      : 'Offer 1-on-1 sessions & 48h trials'}
                  </p>
                </div>
                <Heart className="w-4 h-4 text-slate-700 dark:text-gray-300" />
              </div>

              <div className="flex items-end justify-between mt-6">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-extrabold text-slate-950 dark:text-white">
                    {profile.teaching_rating > 0 ? profile.teaching_rating.toFixed(2) : '4.90'}
                  </span>
                  <span className="text-xs font-bold text-slate-700 dark:text-gray-300">★ rating</span>
                </div>
                <span className="text-xs font-extrabold text-slate-800 dark:text-white">48h trial</span>
              </div>
            </div>

            <div
              onClick={() => setSubTab('availability')}
              className="rounded-3xl bg-[#f3efe2] dark:bg-amber-500/15 p-5 cursor-pointer hover:scale-[1.01] transition-transform"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-slate-950 dark:text-white">
                    {learnSkills[0]?.name || 'Set Your Learning Goals'}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-gray-300 mt-0.5">
                    {learnSkills.length > 1
                      ? `Also learning ${learnSkills.slice(1).map((s) => s.name).join(', ')}`
                      : 'Match with mentors who teach your goals'}
                  </p>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-700 dark:text-gray-300" />
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================
            RIGHT COLUMN (7 cols): Segmented Tabs + Interactive Management + Timeline
           ============================================================ */}
        <div className="lg:col-span-7 space-y-5">
          
          {/* Segmented Pill Switcher (Reference #4: Courses | Source files | Discussion) */}
          <div className="rounded-[1.75rem] bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 p-2 flex gap-1.5 overflow-x-auto shadow-sm">
            {subTabs.map((t) => {
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`flex-1 py-2.5 px-4 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-[#f4f4f1] dark:bg-white/10 text-slate-950 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:text-gray-400 dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* ------------------------------------------------------------
              VIEW A: DUAL-ROLE SKILLS MANAGER
             ------------------------------------------------------------ */}
          {subTab === 'skills' && (
            <div className="rounded-[2rem] bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 p-6 sm:p-8 space-y-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-950 dark:text-white">
                    Dual-Role Skills Matrix
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-gray-400">
                    Add up to 5 skills you can teach and 5 skills you want to learn.
                  </p>
                </div>

                <div className="inline-flex rounded-full p-1 bg-[#f4f4f1] dark:bg-white/5">
                  <button
                    type="button"
                    onClick={() => setSkillTarget('TEACH')}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                      skillTarget === 'TEACH'
                        ? 'bg-[#111318] text-white dark:bg-indigo-600'
                        : 'text-slate-600 dark:text-gray-400'
                    }`}
                  >
                    + Teach ({teachSkills.length}/5)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSkillTarget('LEARN')}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                      skillTarget === 'LEARN'
                        ? 'bg-teal-500 text-slate-950'
                        : 'text-slate-600 dark:text-gray-400'
                    }`}
                  >
                    + Learn ({learnSkills.length}/5)
                  </button>
                </div>
              </div>

              {/* Search & Custom Skill Input */}
              <div className="space-y-3">
                <div className="relative">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={skillQuery}
                    onChange={(e) => setSkillQuery(e.target.value)}
                    placeholder={`Search or create a skill for ${
                      skillTarget === 'TEACH' ? 'Your Expertise' : 'Learning Goals'
                    }...`}
                    className="w-full pl-12 pr-5 py-3.5 rounded-full bg-[#f4f4f1] dark:bg-white/[0.05] text-sm font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/30"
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
                        className="px-4 py-2 rounded-full text-xs font-bold bg-[#f4f4f1] hover:bg-slate-200 text-slate-800 dark:bg-white/10 dark:text-gray-200 flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> {s.name}
                      </button>
                    ))}
                    {!exactSkillExists && (
                      <button
                        type="button"
                        disabled={addingSkill}
                        onClick={() => handleAddSkill({ name: skillQuery.trim() })}
                        className="px-4 py-2 rounded-full text-xs font-bold border-2 border-dashed border-indigo-500 text-indigo-600 dark:text-indigo-300 flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Create “{skillQuery.trim()}”
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Two Pastel Cards: Expertise vs Learning Goals */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-3xl bg-[#e2e3f8]/60 dark:bg-indigo-500/10 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-indigo-200">
                    <Briefcase className="w-4 h-4" /> Expertise You Teach ({teachSkills.length}/5)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {teachSkills.length === 0 ? (
                      <p className="text-xs text-slate-500">No teaching skills added yet.</p>
                    ) : (
                      teachSkills.map((s) => (
                        <span
                          key={s.id}
                          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#111318] text-white"
                        >
                          {s.name}
                          <button
                            type="button"
                            onClick={() => handleRemoveSkill(s.id)}
                            className="hover:text-rose-300 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-3xl bg-[#d9ebf4]/70 dark:bg-sky-500/10 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-sky-200">
                    <GraduationCap className="w-4 h-4" /> Learning Goals ({learnSkills.length}/5)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {learnSkills.length === 0 ? (
                      <p className="text-xs text-slate-500">No learning goals added yet.</p>
                    ) : (
                      learnSkills.map((s) => (
                        <span
                          key={s.id}
                          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-teal-500 text-slate-950"
                        >
                          {s.name}
                          <button
                            type="button"
                            onClick={() => handleRemoveSkill(s.id)}
                            className="hover:text-red-700 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------
              VIEW B: WEEKLY AVAILABILITY & TIMELINE (Reference #4 Left Card)
             ------------------------------------------------------------ */}
          {subTab === 'availability' && (
            <div className="rounded-[2rem] bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 p-6 sm:p-8 space-y-6 shadow-sm">
              <div>
                <h2 className="text-xl font-extrabold text-slate-950 dark:text-white">
                  Weekly Teaching Availability
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-gray-400">
                  Add recurring time slots so learners can book sessions or 48h trials with you.
                </p>
              </div>

              <form onSubmit={handleAddSlot} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <select
                  value={newSlot.day_of_week}
                  onChange={(e) => setNewSlot({ ...newSlot, day_of_week: Number(e.target.value) })}
                  className="px-4 py-3 rounded-2xl bg-[#f4f4f1] dark:bg-[#0d101d] text-sm font-bold text-slate-900 dark:text-white outline-none"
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
                  className="px-4 py-3 rounded-2xl bg-[#f4f4f1] dark:bg-white/[0.05] text-sm font-bold text-slate-900 dark:text-white outline-none"
                />

                <input
                  type="time"
                  required
                  value={newSlot.end_time}
                  onChange={(e) => setNewSlot({ ...newSlot, end_time: e.target.value })}
                  className="px-4 py-3 rounded-2xl bg-[#f4f4f1] dark:bg-white/[0.05] text-sm font-bold text-slate-900 dark:text-white outline-none"
                />

                <button
                  type="submit"
                  disabled={addingSlot}
                  className="px-5 py-3 rounded-2xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Slot
                </button>
              </form>

              {/* Timeline-style Schedule Blocks (Reference #4) */}
              <div className="space-y-3 pt-2">
                {availability.length === 0 ? (
                  <div className="py-10 text-center rounded-2xl border border-dashed border-slate-300 dark:border-white/15 text-sm text-slate-500">
                    No weekly availability slots added yet.
                  </div>
                ) : (
                  availability.map((slot, idx) => {
                    const blockStyles = [
                      'bg-[#ebe3f8] text-slate-950 dark:bg-purple-500/20 dark:text-white',
                      'bg-[#111318] text-white dark:bg-[#1e2230]',
                      'bg-[#f3efe2] text-slate-950 dark:bg-amber-500/20 dark:text-white',
                    ];
                    const style = blockStyles[idx % blockStyles.length];
                    return (
                      <div
                        key={slot.availability_id}
                        className={`${style} rounded-2xl px-5 py-4 flex items-center justify-between transition`}
                      >
                        <div>
                          <span className="text-xs font-extrabold uppercase tracking-wider opacity-75">
                            {DAYS.find((d) => d.value === slot.day_of_week)?.label}
                          </span>
                          <p className="text-base font-extrabold mt-0.5">
                            {slot.start_time} – {slot.end_time}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteSlot(slot.availability_id)}
                          className="p-2 rounded-xl hover:bg-red-500/20 text-rose-500 transition cursor-pointer"
                          title="Delete slot"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------
              VIEW C: REVIEWS & FEEDBACK
             ------------------------------------------------------------ */}
          {subTab === 'reviews' && (
            <div className="rounded-[2rem] bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 p-6 sm:p-8 space-y-5 shadow-sm">
              <h2 className="text-xl font-extrabold text-slate-950 dark:text-white">
                Two-Way Reviews & Reputation
              </h2>

              {recentReviews.length === 0 ? (
                <div className="py-12 text-center rounded-3xl bg-[#f4f4f1] dark:bg-white/[0.03] text-sm text-slate-500">
                  Completed sessions will appear here with ratings from your learners and mentors.
                </div>
              ) : (
                <div className="space-y-3">
                  {recentReviews.map((rev) => {
                    const revAvatar = resolveAvatarSrc(rev.reviewer_avatar);
                    return (
                      <div
                        key={rev.review_id}
                        className="p-4 rounded-2xl bg-[#f8f8f6] dark:bg-white/[0.04] flex items-start gap-3.5"
                      >
                        <div className="w-10 h-10 rounded-full bg-indigo-500/10 overflow-hidden shrink-0">
                          {revAvatar ? (
                            <img src={revAvatar} alt={rev.reviewer_name} className="w-full h-full object-contain" />
                          ) : (
                            <User className="w-5 h-5 m-auto text-indigo-500" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                              {rev.reviewer_name || 'Gyaan2Gain Peer'}
                            </p>
                            <span className="text-xs font-extrabold text-amber-500 flex items-center gap-1">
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
              )}
            </div>
          )}

          {/* ------------------------------------------------------------
              VIEW D: EDIT PROFILE DETAILS
             ------------------------------------------------------------ */}
          {subTab === 'edit' && (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-[2rem] bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 p-6 sm:p-8 space-y-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-950 dark:text-white">Edit Profile Details</h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-gray-400">
                    Update your name, username, city, bio, or character illustration.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAvatarPickerOpen(true)}
                  className="px-4 py-2 rounded-full bg-[#e2e3f8] text-slate-900 text-xs font-bold hover:opacity-90 transition cursor-pointer"
                >
                  Change Character
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 ml-3">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={profile.full_name}
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                    className="w-full px-5 py-3.5 rounded-full bg-[#f4f4f1] dark:bg-white/[0.05] text-sm font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 ml-3">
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
                    className="w-full px-5 py-3.5 rounded-full bg-[#f4f4f1] dark:bg-white/[0.05] text-sm font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 ml-3">
                    City
                  </label>
                  <input
                    type="text"
                    value={profile.city}
                    onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                    placeholder="e.g. Panipat, Haryana"
                    className="w-full px-5 py-3.5 rounded-full bg-[#f4f4f1] dark:bg-white/[0.05] text-sm font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 ml-3">
                    Biography
                  </label>
                  <textarea
                    rows={4}
                    value={profile.bio}
                    onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                    placeholder="Tell others what you can teach and what you're excited to learn..."
                    className="w-full px-5 py-4 rounded-3xl bg-[#f4f4f1] dark:bg-white/[0.05] text-sm font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/30 resize-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSubTab('skills')}
                  className="px-6 py-3 rounded-full text-sm font-bold text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-8 py-3 rounded-full bg-[#111318] dark:bg-indigo-600 text-white text-sm font-bold shadow-lg flex items-center gap-2 transition cursor-pointer"
                >
                  {savingProfile ? <Loader size={16} color="#fff" /> : <Check className="w-4 h-4" />}
                  Save Changes
                </button>
              </div>
            </form>
          )}

          {/* Community Peers Card (Always visible below active sub-tab) */}
          <div className="rounded-[2rem] bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-950 dark:text-white">
                Peers & Mentors in Community
              </h3>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">Dual-Role Network</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(suggestedPeers.length > 0
                ? suggestedPeers.slice(0, 4)
                : [
                    { user_id: '1', full_name: 'Aarav Sharma', primary_skill: 'Web Development', teaching_rating: 4.9, profile_image_url: 'svg:Afterclap-2.svg' },
                    { user_id: '2', full_name: 'Priya Nair', primary_skill: 'UI/UX Design', teaching_rating: 4.85, profile_image_url: 'svg:OSLO-4.svg' },
                  ]
              ).map((peer) => {
                const pAvatar = resolveAvatarSrc(peer.profile_image_url);
                return (
                  <div
                    key={peer.user_id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#f8f8f6] dark:bg-white/[0.04]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#d9ebf4] dark:bg-indigo-500/20 overflow-hidden shrink-0">
                        {pAvatar && <img src={pAvatar} alt={peer.full_name} className="w-full h-full object-contain" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                          {peer.full_name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-gray-400 truncate">
                          {peer.primary_skill || peer.city || 'Peer Mentor'}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-white dark:bg-white/10 text-slate-800 dark:text-white shrink-0">
                      ★ {Number(peer.teaching_rating || 4.8).toFixed(1)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================
          CHARACTER SVG AVATAR PICKER MODAL (All 95 Characters)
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
              className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-[2rem] bg-white dark:bg-[#141720] border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between shrink-0">
                <div>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-indigo-500" />
                    Choose Your Character ({PROFILE_AVATARS.length})
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-gray-400">
                    Pick the character illustration that best describes you across Gyaan2Gain.
                  </p>
                </div>
                <button
                  onClick={() => setAvatarPickerOpen(false)}
                  className="w-9 h-9 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-gray-300 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 shrink-0">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={avatarSearch}
                    onChange={(e) => setAvatarSearch(e.target.value)}
                    placeholder="Filter characters (e.g. Funny Bunny, OSLO, Upstream, Guacamole)..."
                    className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#f4f4f1] dark:bg-white/[0.05] text-sm text-slate-900 dark:text-white outline-none"
                  />
                </div>

                <div className="flex gap-2 overflow-x-auto pb-1">
                  {AVATAR_COLLECTIONS.map((col) => {
                    const active = avatarCollection === col;
                    return (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setAvatarCollection(col)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                          active
                            ? 'bg-[#111318] text-white dark:bg-indigo-600'
                            : 'bg-[#f4f4f1] text-slate-600 hover:bg-slate-200 dark:bg-white/[0.06] dark:text-gray-300'
                        }`}
                      >
                        {col}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4 overflow-y-auto pr-1">
                {filteredAvatars.map((av) => {
                  const selected = profile.profile_image_url === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => handleSelectCharacterAvatar(av.id)}
                      className={`group p-3 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 cursor-pointer ${
                        selected
                          ? 'border-indigo-600 bg-indigo-500/10 scale-[1.03]'
                          : 'border-slate-200/80 dark:border-white/10 hover:border-indigo-400 bg-[#f8f8f6] dark:bg-white/[0.03]'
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