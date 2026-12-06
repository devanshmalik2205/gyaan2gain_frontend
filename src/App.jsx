import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Home, Search, Calendar, User, ArrowRight, BookOpen,
  LogOut, Lock, X, Check, ArrowLeft, Briefcase, GraduationCap,
  ChevronLeft, Plus, Sparkles, Bell, Clock,
  ArrowUpRight, Flame, CheckCircle2, Compass, Layers,
  SlidersHorizontal, Play, Flag, ShieldAlert, Phone, Mail
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import {
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut
} from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { animate, stagger } from 'animejs';
import LandingPage from './landing/LandingPage.jsx';
import Loader from './ui/Loader.jsx';
import SpotlightCard from './reactbits/SpotlightCard.jsx';
import ThemeToggle from './ui/ThemeToggle.jsx';
import { useTheme } from './ui/theme.jsx';
import ProfileTab from './components/ProfileTab.jsx';
import {
  CreateListingModal,
  ListingBookingModal,
  PostSessionSettlementModal,
  formatPricingUnit,
} from './components/MarketplaceModals.jsx';
import { ReportModal, AdminModerationTab } from './components/SafetyModeration.jsx';
import PublicMentorDrawer from './components/PublicMentorDrawer.jsx';
import { BookingsScheduleTimetable, HomeTimetableWidget } from './components/InteractiveTimetable.jsx';
import {
  getListingDailyLimit,
  getLocalDateKey,
  countSessionsForListingOnDate,
  readStoredDailyLimits,
  readDeletedListingIds,
  getBookingContact,
  saveStoredBookingWindow,
  getBookingWindow,
  getListingSchedule,
  formatTime12h,
  stripMetaTag,
} from './utils/listingLimits.js';
import { useRealtimeSync, emitSync } from './utils/useRealtimeSync.js';
import { PROFILE_AVATARS, resolveAvatarSrc } from './utils/profileAvatars.js';

// Asset Imports
import logoLight from './assets/Gyan2Gain_light.png';
import logoDark from './assets/Gyan2Gain_dark.png';
import logoMarkNoText from './assets/Gyan2Gain_no_text.png';
import gyaanAnimation from './assets/gyaan2gain.gif';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let app;
let auth;
try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
} catch (error) {
  console.warn("Firebase initialization skipped (missing config).");
}

const BACKEND_URL = import.meta.env.VITE_API_URL || "http://localhost:10000";

const fetchWithTimeout = async (url, options = {}, timeoutMs = 5000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

// ==========================================
// LOGIN PAGE
// ==========================================
const LoginPage = ({ onGuestLogin, onBack }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { isDark } = useTheme();

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    if (!email || !password || password.length < 6) {
      setError("Please enter a valid email and a password (min 6 chars).");
      return;
    }
    setError('');
    setLoading(true);

    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      console.error(err);
      setError(err.message.replace("Firebase: ", ""));
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError('');
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error(err);
      setError(err.message.replace("Firebase: ", ""));
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[100dvh] w-full bg-[#f6f6f4] dark:bg-[#090a0f] overflow-hidden font-sans text-slate-900 dark:text-white transition-colors duration-300 relative">
      {/* Left Side - Full Cover Animation Panel */}
      <div className="hidden lg:flex flex-col justify-between w-[45%] relative overflow-hidden shrink-0 p-10 xl:p-12 shadow-[20px_0_40px_rgba(0,0,0,0.1)] z-30 h-[100dvh]">
         <img 
           src={gyaanAnimation} 
           alt="Gyaan2Gain Experience" 
           className="absolute inset-0 w-full h-full object-cover z-0" 
         />
         <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/35 to-slate-950/90 z-0 pointer-events-none"></div>
         
         <div className="z-10 flex items-center gap-2 text-white/90 hover:text-white transition-colors cursor-pointer w-fit drop-shadow-md" onClick={onBack}>
           <ArrowRight className="w-4 h-4 rotate-180" />
           <span className="text-sm font-semibold tracking-wide uppercase">Back to Home</span>
         </div>

         <div className="z-10 mt-auto drop-shadow-lg">
           <p className="text-sm text-white/80 font-medium tracking-wide">Global knowledge sharing made simple – peer-to-peer mentorships for you.</p>
         </div>
      </div>

      {/* Right Side - Auth Panel */}
      <div className="w-full lg:w-[55%] h-[100dvh] flex flex-col relative z-20 transition-colors duration-300 overflow-y-auto">
        <div className="w-full px-6 py-6 md:px-10 lg:px-16 flex justify-end items-center shrink-0">
           <ThemeToggle />
        </div>

        <button onClick={onBack} className="lg:hidden absolute top-8 left-6 flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-slate-800 dark:text-gray-500 dark:hover:text-white transition-colors uppercase tracking-wider">
          <ArrowRight className="w-4 h-4 rotate-180" /> Back
        </button>

        <div className="flex-1 flex flex-col justify-center items-center px-6 sm:px-12 w-full max-w-md mx-auto py-8">
          <div className="w-full relative flex flex-col items-center">
            <div className="w-full flex justify-center mb-8">
              <img 
                src={isDark ? logoDark : logoLight} 
                alt="Gyaan2Gain" 
                className="h-20 md:h-24 w-auto drop-shadow-sm object-contain" 
              />
            </div>
            
            <h2 className="text-3xl sm:text-[2.25rem] font-extrabold text-slate-900 dark:text-white mb-2 tracking-tight text-center w-full">
              {isSignUp ? "Create Account" : "Sign In"}
            </h2>
            <p className="text-slate-500 dark:text-gray-400 mb-8 text-sm sm:text-base text-center w-full">
              {isSignUp ? "Join our community of learners and mentors." : "Welcome back! Please enter your details."}
            </p>

            {error && (
              <div className="w-full bg-red-50 text-red-600 p-3 rounded-xl text-sm mb-6 flex items-center gap-2 border border-red-100 dark:bg-red-500/10 dark:border-red-500/20">
                <X className="w-4 h-4 shrink-0" /> {error}
              </div>
            )}

            <form onSubmit={handleEmailAuth} className="space-y-4 w-full">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email or Username"
                className="w-full px-6 py-4 bg-white text-slate-900 placeholder-slate-400 border border-slate-200/80 rounded-full focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 dark:bg-white/5 dark:text-white dark:border-white/10 dark:placeholder-gray-500 outline-none transition-all text-sm font-medium shadow-sm"
              />
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full px-6 py-4 bg-white text-slate-900 placeholder-slate-400 border border-slate-200/80 rounded-full focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 dark:bg-white/5 dark:text-white dark:border-white/10 dark:placeholder-gray-500 outline-none transition-all text-sm font-medium shadow-sm pr-12"
                />
                <Lock className="w-4 h-4 absolute right-6 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>

              {!isSignUp && (
                 <div className="flex justify-end pt-1 pb-1 w-full">
                   <button type="button" className="text-[13px] font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 transition-colors">
                     Forgot password?
                   </button>
                 </div>
              )}

              <div className="pt-2">
                <button type="submit" disabled={loading} className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-[#111318] hover:bg-black dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-base font-bold rounded-full shadow-xl transition-all disabled:opacity-70">
                  {loading ? <Loader size={20} color="#ffffff" /> : (
                    <>
                      <span>{isSignUp ? "Sign Up" : "Sign In"}</span>
                      <ArrowRight className="w-4 h-4 font-bold" />
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="mt-6 flex items-center gap-4 w-full before:h-px before:flex-1 before:bg-slate-200 dark:before:bg-white/10 after:h-px after:flex-1 after:bg-slate-200 dark:after:bg-white/10">
              <span className="text-xs font-semibold text-slate-400 dark:text-gray-500 uppercase tracking-wider">Or</span>
            </div>

            <div className="mt-6 w-full">
              <button 
                type="button" 
                onClick={handleGoogleAuth}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-white text-slate-700 font-bold text-sm rounded-full border border-slate-200 hover:bg-slate-50 transition-all dark:bg-white/5 dark:text-white dark:border-white/10 dark:hover:bg-white/10 shadow-sm"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </button>
            </div>
            
            <div className="mt-8 flex flex-col items-center gap-3 w-full">
              <div className="text-sm font-medium text-slate-500 dark:text-gray-400 text-center">
                {isSignUp ? "Already have an account?" : "Don't have an account?"}{' '}
                <button 
                  type="button"
                  onClick={() => setIsSignUp(!isSignUp)} 
                  className="font-bold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 transition-colors"
                >
                  {isSignUp ? 'Sign In' : 'Create an Account'}
                </button>
              </div>
              
              <button 
                type="button"
                onClick={onGuestLogin} 
                className="text-sm font-semibold text-slate-400 hover:text-slate-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
              >
                Skip & Continue as Guest
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// ONBOARDING FLOW COMPONENT (With Character SVG Selector)
// ==========================================
const OnboardingFlow = ({ user, onComplete, onLogout }) => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [availableSkills, setAvailableSkills] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const { isDark } = useTheme();
  
  const [formData, setFormData] = useState({
    fullName: user?.displayName || '',
    username: '',
    bio: '',
    city: '',
    profileImageUrl: PROFILE_AVATARS[0]?.id || 'svg:Afterclap.svg',
    teachSkills: [],
    learnSkills: []
  });

  useEffect(() => {
    const fetchSkills = async () => {
      try {
        const res = await fetchWithTimeout(`${BACKEND_URL}/api/skills`, {}, 5000);
        if (res.ok) {
          const data = await res.json();
          setAvailableSkills(data.skills || []);
        }
      } catch (err) {
        console.error("Failed to fetch skills:", err);
      }
    };
    fetchSkills();
  }, []);

  const handleNext = () => {
    setSubmitError('');
    if (step === 1 && (!formData.fullName || !formData.username)) {
      setSubmitError("Please fill in your Full Name and Username to continue.");
      return;
    }
    setStep(prev => Math.min(prev + 1, 3));
  };
  
  const handleBack = () => {
    setSubmitError('');
    setStep(prev => Math.max(prev - 1, 1));
  };

  const toggleSkill = (type, skillObj) => {
    setFormData(prev => {
      const list = prev[type];
      if (list.some(s => s.id === skillObj.id)) {
          return { ...prev, [type]: list.filter(s => s.id !== skillObj.id) };
      }
      if (list.length >= 5) return prev; 
      return { ...prev, [type]: [...list, skillObj] };
    });
  };

  const handleAddCustomSkill = (type) => {
    if (!searchQuery.trim()) return;
    const cleanSearch = searchQuery.trim();
    const existing = availableSkills.find(s => s.name.toLowerCase() === cleanSearch.toLowerCase());
    if (existing) {
       toggleSkill(type, { id: existing.skill_id, name: existing.name, isCustom: false });
    } else {
       const newId = generateUUID();
       const newSkill = { skill_id: newId, name: cleanSearch };
       setAvailableSkills(prev => [...prev, newSkill]);
       toggleSkill(type, { id: newId, name: cleanSearch, isCustom: true });
    }
    setSearchQuery('');
  };

  const handleSubmit = async () => {
    setLoading(true);
    setSubmitError('');
    try {
      const idToken = await user.getIdToken();
      const res = await fetch(`${BACKEND_URL}/api/onboarding`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      
      if (res.ok && data.success) {
        onComplete(formData.profileImageUrl);
      } else {
        setSubmitError(data.message || "Failed to save profile. Username might be taken.");
      }
    } catch (err) {
      console.error(err);
      setSubmitError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { num: 1, title: 'Profile Details', desc: 'Character & identity', icon: User },
    { num: 2, title: 'Your Expertise', desc: 'What you can teach', icon: Briefcase },
    { num: 3, title: 'Learning Goals', desc: 'What you want to learn', icon: GraduationCap }
  ];

  const filteredSkills = availableSkills?.filter(s => s?.name?.toLowerCase().includes(searchQuery.toLowerCase())) || [];
  const exactMatchExists = availableSkills?.some(s => s?.name?.toLowerCase() === searchQuery.trim().toLowerCase());

  return (
    <div className="flex flex-col md:flex-row h-[100dvh] w-full bg-[#f6f6f4] dark:bg-[#090a0f] text-slate-900 dark:text-white font-sans transition-colors duration-300 overflow-hidden">
      {/* Top Bar for Mobile */}
      <div className="md:hidden w-full bg-white dark:bg-[#111318] border-b border-slate-200 dark:border-white/5 px-6 py-6 z-20 shadow-sm flex flex-col items-center shrink-0">
        <div className="w-full flex justify-between items-center mb-6">
          <button onClick={step > 1 ? handleBack : onLogout} className="text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors p-2 -ml-2">
             <ArrowLeft className="w-5 h-5" />
          </button>
          <img src={isDark ? logoDark : logoLight} alt="Gyaan2Gain" className="h-8 w-auto object-contain" />
          <ThemeToggle />
        </div>
        
        <div className="w-full max-w-sm relative flex justify-between items-start mt-2">
          <div className="absolute top-[1.125rem] left-[10%] right-[10%] h-[2px] bg-slate-100 dark:bg-white/5 z-0" />
          <div className="absolute top-[1.125rem] left-[10%] h-[2px] bg-indigo-600 dark:bg-indigo-500 z-0 transition-all duration-500" style={{ width: `${((step - 1) / 2) * 80}%` }} />

          {steps.map(s => {
            const isCompleted = step > s.num;
            const isActive = step === s.num;
            const Icon = s.icon;
            return (
              <div key={s.num} className="relative z-10 flex flex-col items-center gap-2">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-500 border-2 ${
                  isCompleted ? 'bg-indigo-600 border-indigo-600 text-white' : 
                  isActive ? 'bg-white dark:bg-[#111318] border-indigo-600 text-indigo-600 dark:text-indigo-400 scale-110' : 
                  'bg-white dark:bg-[#111318] border-slate-200 dark:border-white/10 text-slate-400'
                }`}>
                  {isCompleted ? <Check className="w-4 h-4" strokeWidth={3} /> : <Icon className="w-4 h-4" />}
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`}>
                  Step {s.num}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Left Sidebar for Desktop */}
      <div className="hidden md:flex flex-col w-[320px] lg:w-[380px] bg-[#111318] text-white p-8 relative z-20 h-full overflow-y-auto shrink-0">
         <div className="flex items-center justify-between shrink-0 mb-8">
            <button onClick={step > 1 ? handleBack : onLogout} className="flex items-center justify-center w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer">
              <ChevronLeft className="w-5 h-5 pr-0.5" />
            </button>
            <ThemeToggle />
         </div>

         <div className="flex flex-col flex-1 items-center justify-center w-full py-4">
             <img src={logoDark} alt="Gyaan2Gain" className="h-20 lg:h-24 w-auto object-contain mb-10 shrink-0" />

             <div className="flex flex-col gap-10 relative px-4 w-full max-w-[240px]">
                <div className="absolute left-[2.5rem] top-6 bottom-6 w-[2px] bg-white/10 z-0" />
                <div className="absolute left-[2.5rem] top-6 w-[2px] bg-teal-400 z-0 transition-all duration-500" style={{ height: `calc(${((step - 1) / 2) * 100}% - 1.5rem)` }} />

                {steps.map(s => {
                  const isCompleted = step > s.num;
                  const isActive = step === s.num;
                  const Icon = s.icon;
                  return (
                    <div key={s.num} className="relative z-10 flex items-start gap-6">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500 border-2 shrink-0 ${
                        isCompleted ? 'bg-teal-400 border-teal-400 text-slate-950' : 
                        isActive ? 'bg-[#111318] border-teal-400 text-teal-400 scale-110' : 
                        'bg-[#111318] border-white/15 text-gray-500'
                      }`}>
                        {isCompleted ? <Check className="w-5 h-5" strokeWidth={3} /> : <Icon className="w-5 h-5" />}
                      </div>
                      <div className={`pt-1.5 ${!isActive && !isCompleted ? 'opacity-45' : 'opacity-100'}`}>
                        <p className="text-[10px] font-extrabold uppercase tracking-widest mb-1 text-teal-400">Step {s.num}</p>
                        <h4 className="text-base font-bold text-white">{s.title}</h4>
                        <p className="text-xs text-gray-400 mt-1">{s.desc}</p>
                      </div>
                    </div>
                  );
                })}
             </div>
         </div>
      </div>

      {/* Right Content Panel */}
      <div className="flex-1 flex flex-col h-full overflow-y-auto relative bg-[#f6f6f4] dark:bg-[#090a0f]">
        <div className="w-full max-w-3xl mx-auto px-6 py-12 md:py-16 lg:px-20 flex-1 flex flex-col justify-start">
          <AnimatePresence>
            {submitError && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mb-8 w-full bg-red-50 text-red-600 px-6 py-4 rounded-full text-sm flex items-center gap-3 border border-red-100 dark:bg-red-500/10 dark:border-red-500/20 font-medium">
                <X className="w-5 h-5 shrink-0" /> {submitError}
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8 w-full">
                <div>
                  <h2 className="text-3xl md:text-[2.5rem] font-extrabold tracking-tight mb-3">Welcome aboard.</h2>
                  <p className="text-slate-500 dark:text-gray-400 text-lg">Pick the character that best describes you and set up your identity.</p>
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-gray-400 uppercase tracking-wider ml-4">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Choose Your Character ({PROFILE_AVATARS.length} options)
                  </label>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 max-h-56 overflow-y-auto p-3 rounded-3xl bg-white dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10">
                    {PROFILE_AVATARS.map((av) => {
                      const isSelected = formData.profileImageUrl === av.id;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => setFormData({ ...formData, profileImageUrl: av.id })}
                          className={`p-2 rounded-2xl border-2 transition-all flex flex-col items-center gap-1 cursor-pointer ${
                            isSelected
                              ? 'border-indigo-600 bg-indigo-500/10 shadow-md scale-[1.04]'
                              : 'border-transparent hover:border-slate-200 dark:hover:border-white/15 bg-slate-50/70 dark:bg-white/[0.02]'
                          }`}
                        >
                          <img src={av.url} alt={av.label} loading="lazy" className="w-12 h-12 object-contain" />
                          <span className="text-[10px] font-bold text-slate-600 dark:text-gray-300 truncate w-full text-center">
                            {av.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                
                <div className="space-y-5 w-full">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-gray-400 mb-2 uppercase tracking-wider ml-4">Full Name <span className="text-red-500">*</span></label>
                    <input type="text" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} placeholder="e.g. Devansh Malik" className="w-full px-6 py-4 bg-white text-slate-900 placeholder-slate-400 rounded-full focus:ring-2 focus:ring-indigo-500/30 dark:bg-white/[0.04] dark:text-white outline-none font-medium shadow-sm" />
                  </div>
                  
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-gray-400 mb-2 uppercase tracking-wider ml-4">Unique Username <span className="text-red-500">*</span></label>
                    <input type="text" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '')})} placeholder="e.g. dev2205" className="w-full px-6 py-4 bg-white text-slate-900 placeholder-slate-400 rounded-full focus:ring-2 focus:ring-indigo-500/30 dark:bg-white/[0.04] dark:text-white outline-none font-medium shadow-sm" />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-gray-400 mb-2 uppercase tracking-wider ml-4">City (Optional)</label>
                    <input type="text" value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} placeholder="e.g. Panipat, India" className="w-full px-6 py-4 bg-white text-slate-900 placeholder-slate-400 rounded-full focus:ring-2 focus:ring-indigo-500/30 dark:bg-white/[0.04] dark:text-white outline-none font-medium shadow-sm" />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-gray-400 mb-2 uppercase tracking-wider ml-4">Short Biography (Optional)</label>
                    <textarea value={formData.bio} onChange={e => setFormData({...formData, bio: e.target.value})} placeholder="Tell us a bit about your skills and learning goals..." rows={3} className="w-full px-6 py-4 bg-white text-slate-900 placeholder-slate-400 rounded-3xl focus:ring-2 focus:ring-indigo-500/30 dark:bg-white/[0.04] dark:text-white outline-none resize-none font-medium shadow-sm"></textarea>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8 w-full">
                <div>
                  <h2 className="text-3xl md:text-[2.5rem] font-extrabold tracking-tight mb-3">Your Expertise.</h2>
                  <p className="text-slate-500 dark:text-gray-400 text-lg">Search and select up to 5 skills you can mentor others in.</p>
                </div>

                <div className="space-y-6">
                  <div className="relative">
                    <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-indigo-400" />
                    <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search for skills (e.g. Python, UI Design)..." className="w-full pl-14 pr-6 py-4 bg-white text-slate-900 placeholder-slate-400 rounded-full dark:bg-white/[0.04] dark:text-white outline-none font-semibold shadow-sm" />
                  </div>

                  <div className="flex flex-wrap gap-3 max-h-[380px] overflow-y-auto pr-2 items-center">
                    {filteredSkills.map(skill => {
                      const isSelected = formData.teachSkills.some(s => s.id === skill.skill_id);
                      return (
                        <button key={skill.skill_id} onClick={() => toggleSkill('teachSkills', { id: skill.skill_id, name: skill.name, isCustom: false })} className={`px-6 py-3 rounded-full text-sm font-bold border transition-all flex items-center gap-2 ${isSelected ? 'bg-[#111318] border-[#111318] text-white dark:bg-indigo-600 dark:border-indigo-600' : 'bg-white border-transparent text-slate-700 dark:bg-white/[0.04] dark:text-gray-300 shadow-sm'}`}>
                          {skill.name}
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                        </button>
                      );
                    })}
                    {searchQuery.trim() && !exactMatchExists && (
                       <button onClick={() => handleAddCustomSkill('teachSkills')} className="px-6 py-3 rounded-full text-sm font-bold border-2 border-dashed border-indigo-400 text-indigo-600 dark:text-indigo-300 flex items-center gap-2">
                          <Plus className="w-4 h-4" /> Add "{searchQuery}"
                       </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8 w-full">
                <div>
                  <h2 className="text-3xl md:text-[2.5rem] font-extrabold tracking-tight mb-3">Learning Goals.</h2>
                  <p className="text-slate-500 dark:text-gray-400 text-lg">Search and select up to 5 skills you want to learn from peers.</p>
                </div>

                <div className="space-y-6">
                  <div className="relative">
                    <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-indigo-400" />
                    <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search for skills..." className="w-full pl-14 pr-6 py-4 bg-white text-slate-900 placeholder-slate-400 rounded-full dark:bg-white/[0.04] dark:text-white outline-none font-semibold shadow-sm" />
                  </div>

                  <div className="flex flex-wrap gap-3 max-h-[380px] overflow-y-auto pr-2 items-center">
                    {filteredSkills.map(skill => {
                      const isSelected = formData.learnSkills.some(s => s.id === skill.skill_id);
                      return (
                        <button key={skill.skill_id} onClick={() => toggleSkill('learnSkills', { id: skill.skill_id, name: skill.name, isCustom: false })} className={`px-6 py-3 rounded-full text-sm font-bold border transition-all flex items-center gap-2 ${isSelected ? 'bg-teal-500 border-teal-500 text-slate-950' : 'bg-white border-transparent text-slate-700 dark:bg-white/[0.04] dark:text-gray-300 shadow-sm'}`}>
                          {skill.name}
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                        </button>
                      );
                    })}
                    {searchQuery.trim() && !exactMatchExists && (
                       <button onClick={() => handleAddCustomSkill('learnSkills')} className="px-6 py-3 rounded-full text-sm font-bold border-2 border-dashed border-teal-400 text-teal-600 dark:text-teal-300 flex items-center gap-2">
                          <Plus className="w-4 h-4" /> Add "{searchQuery}"
                       </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex justify-between items-center mt-12 w-full pt-6">
            <button onClick={step > 1 ? handleBack : onLogout} className="px-8 py-4 text-sm font-bold text-slate-600 bg-white rounded-full dark:bg-white/5 dark:text-gray-300 flex items-center gap-2 shadow-sm">
              <ArrowLeft className="w-4 h-4" /> {step > 1 ? 'Previous' : 'Back to Login'}
            </button>
            
            {step < 3 ? (
              <button onClick={() => { handleNext(); setSearchQuery(''); }} className="px-10 py-4 bg-[#111318] dark:bg-indigo-600 text-white text-sm font-bold rounded-full shadow-xl flex items-center gap-2 ml-auto">
                Next Step <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={handleSubmit} disabled={loading} className="px-10 py-4 bg-teal-400 hover:bg-teal-300 text-slate-950 text-sm font-extrabold rounded-full shadow-xl flex items-center gap-2 ml-auto disabled:opacity-70">
                {loading ? <Loader size={18} color="#090a0f" /> : "Complete Profile"} <Check className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// DATA & CONSTANTS FOR REHAULED WORKSPACE
// ==========================================
const BOOKING_COLUMNS = ['Requested', 'Accepted', 'Trial · 48h', 'Completed'];

const CARD_PASTELS = [
  'bg-[#ede9fe] dark:bg-violet-500/15',
  'bg-[#fef3c7] dark:bg-amber-500/15',
  'bg-[#dbeafe] dark:bg-sky-500/15',
  'bg-[#fce7f3] dark:bg-pink-500/15',
  'bg-[#dcfce7] dark:bg-emerald-500/15',
  'bg-[#f3e8ff] dark:bg-purple-500/15',
];

const FALLBACK_LISTINGS = [
  {
    listing_id: 'demo-1',
    provider_id: '11111111-1111-1111-1111-111111111111',
    title: 'React & Tailwind Architecture',
    description: 'Build production dashboards, reusable hooks, and responsive interfaces 1-on-1.',
    provider_name: 'Aarav Sharma',
    provider_city: 'Bengaluru',
    skill_name: 'Web Development',
    category_name: 'Technology',
    pricing_type: 'PER_HOUR',
    price: 400,
    teaching_rating: 4.9,
    trial_available: true,
    provider_avatar: 'svg:Afterclap-2.svg',
    availability: [],
  },
  {
    listing_id: 'demo-2',
    provider_id: '22222222-2222-2222-2222-222222222222',
    title: 'Figma UI/UX Prototyping',
    description: 'Master auto-layout, design systems, and clickable prototypes from scratch.',
    provider_name: 'Priya Nair',
    provider_city: 'Mumbai',
    skill_name: 'UI/UX Design',
    category_name: 'Design',
    pricing_type: 'PER_SESSION',
    price: 350,
    teaching_rating: 4.85,
    trial_available: true,
    provider_avatar: 'svg:OSLO-4.svg',
    availability: [],
  },
  {
    listing_id: 'demo-3',
    provider_id: '33333333-3333-3333-3333-333333333333',
    title: 'Acoustic Guitar & Chords',
    description: 'Learn strumming patterns, chord transitions, and your first 5 songs smoothly.',
    provider_name: 'Kabir Rao',
    provider_city: 'Pune',
    skill_name: 'Guitar',
    category_name: 'Music',
    pricing_type: 'PER_HOUR',
    price: 300,
    teaching_rating: 4.75,
    trial_available: false,
    provider_avatar: 'svg:Funny Bunny-3.svg',
    availability: [],
  },
];

const WEEKLY_ACTIVITY_BARS = [
  { day: 'Sun', teach: 35, learn: 55 },
  { day: 'Mon', teach: 50, learn: 70 },
  { day: 'Tue', teach: 65, learn: 90, highlight: true },
  { day: 'Wed', teach: 45, learn: 60 },
  { day: 'Thu', teach: 55, learn: 82 },
  { day: 'Fri', teach: 30, learn: 50 },
  { day: 'Sat', teach: 60, learn: 85 },
];

function formatTrialCountdown(trialEnd) {
  if (!trialEnd) return '48h Trial';
  const diffMs = new Date(trialEnd).getTime() - Date.now();
  if (diffMs <= 0) return 'Trial Expired';
  const hrs = Math.floor(diffMs / (1000 * 60 * 60));
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return `${hrs}h ${mins}m left`;
}

function formatLiveSessionTimer(bookingOrEndTime, nowMs, listingsList = []) {
  const isObj = bookingOrEndTime && typeof bookingOrEndTime === 'object';
  const { startMs, endMs } = isObj
    ? getBookingWindow(bookingOrEndTime, listingsList)
    : { startMs: null, endMs: bookingOrEndTime ? new Date(bookingOrEndTime).getTime() : null };

  // 1. Scheduled in the future — timer does NOT start until the slot's scheduled date & time
  if (startMs && nowMs < startMs) {
    const sameDay = getLocalDateKey(startMs) === getLocalDateKey(nowMs);
    if (!sameDay) {
      const dateStr = new Date(startMs).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
      return { phase: 'scheduled', label: `Scheduled · ${dateStr}` };
    }
    const waitSec = Math.max(0, Math.floor((startMs - nowMs) / 1000));
    const hrs = Math.floor(waitSec / 3600);
    const mins = Math.floor((waitSec % 3600) / 60);
    const secs = waitSec % 60;
    if (hrs > 0) return { phase: 'scheduled', label: `Starts today in ${hrs}h ${mins}m` };
    return { phase: 'scheduled', label: `Starts in ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}` };
  }

  // 2. Live countdown between start_time and end_time
  if (!endMs) return { phase: 'live', label: 'Session Live' };
  const diffMs = endMs - nowMs;
  if (diffMs <= 0) return { phase: 'ended', label: '00:00 · Ended' };
  const totalSec = Math.floor(diffMs / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const clockStr =
    hrs > 0
      ? `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return { phase: 'live', label: `Live · ${clockStr}` };
}

const VALID_TABS = ['home', 'search', 'bookings', 'profile', 'admin'];

function readInitialTab(isAdmin) {
  if (typeof window === 'undefined') return 'home';
  const hashTab = window.location.hash.replace(/^#/, '');
  if (VALID_TABS.includes(hashTab) && (hashTab !== 'admin' || isAdmin)) {
    return hashTab;
  }
  try {
    const saved = sessionStorage.getItem('g2g-active-tab');
    if (VALID_TABS.includes(saved) && (saved !== 'admin' || isAdmin)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'home';
}

// ==========================================
// REHAULED MAIN APPLICATION SHELL & HOME
// ==========================================
const MainApp = ({ user, localUserId, isAdmin, avatarId, onAvatarUpdated, onAccountSuspended, onLogout, onNavigateLogin }) => {
  const { isDark } = useTheme();
  const [activeTab, setActiveTabState] = useState(() => readInitialTab(isAdmin)); // 'home' | 'search' | 'bookings' | 'profile' | 'admin'
  const [globalSearch, setGlobalSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [trialOnly, setTrialOnly] = useState(false);
  const [publicMentor, setPublicMentor] = useState(null); // { id, fallback }

  // Live Listings & Modals State
  const [listings, setListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [createListingOpen, setCreateListingOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);

  // Live Role-Aware Bookings & Settlement State
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [bookingRoleFilter, setBookingRoleFilter] = useState(() => {
    try {
      const saved = sessionStorage.getItem('g2g-booking-role');
      return ['ALL', 'LEARNER', 'TEACHER'].includes(saved) ? saved : 'ALL';
    } catch {
      return 'ALL';
    }
  });
  const [bookingViewMode, setBookingViewMode] = useState(() => {
    try {
      const saved = sessionStorage.getItem('g2g-booking-view');
      return saved === 'timetable' ? 'timetable' : 'board';
    } catch {
      return 'board';
    }
  });
  const [bookingSearch, setBookingSearch] = useState('');
  const [sessionDurations, setSessionDurations] = useState({});
  const [updatingBookingId, setUpdatingBookingId] = useState(null);
  const [settlementModal, setSettlementModal] = useState({ booking: null, step: 'payment' });

  // History-aware tab navigation:
  // - Reload restores the exact tab & view from URL hash / sessionStorage
  // - Back from any sub-tab always returns to Home first
  // - Back from Home exits the website naturally
  const setActiveTab = (nextTab) => {
    if (!VALID_TABS.includes(nextTab)) return;
    if (nextTab === 'admin' && !isAdmin) return;
    if (nextTab === activeTab) return;

    try {
      sessionStorage.setItem('g2g-active-tab', nextTab);
    } catch {
      // ignore
    }

    if (nextTab === 'home') {
      if (window.history.state?.g2gTab && window.history.state.g2gTab !== 'home') {
        window.history.back();
        return;
      }
      window.history.replaceState({ g2gTab: 'home' }, '', '#home');
      setActiveTabState('home');
      return;
    }

    if (activeTab === 'home') {
      window.history.pushState({ g2gTab: nextTab }, '', `#${nextTab}`);
    } else {
      window.history.replaceState({ g2gTab: nextTab }, '', `#${nextTab}`);
    }
    setActiveTabState(nextTab);
  };

  useEffect(() => {
    try {
      sessionStorage.setItem('g2g-booking-role', bookingRoleFilter);
    } catch {
      // ignore
    }
  }, [bookingRoleFilter]);

  useEffect(() => {
    try {
      sessionStorage.setItem('g2g-booking-view', bookingViewMode);
    } catch {
      // ignore
    }
  }, [bookingViewMode]);

  useEffect(() => {
    const initialTab = activeTab;
    if (window.history.state?.g2gTab !== initialTab) {
      if (initialTab === 'home') {
        window.history.replaceState({ g2gTab: 'home' }, '', '#home');
      } else {
        // Seed Home underneath so browser Back from a reloaded sub-tab returns to Home first
        window.history.replaceState({ g2gTab: 'home' }, '', '#home');
        window.history.pushState({ g2gTab: initialTab }, '', `#${initialTab}`);
      }
    }

    const handlePopState = (e) => {
      const hashTab = window.location.hash.replace(/^#/, '');
      const next = e.state?.g2gTab || (VALID_TABS.includes(hashTab) ? hashTab : 'home');
      const safeTab = next === 'admin' && !isAdmin ? 'home' : next;
      try {
        sessionStorage.setItem('g2g-active-tab', safeTab);
      } catch {
        // ignore
      }
      setActiveTabState(safeTab);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isAdmin]);

  // Live 1-Second Clock & Notifications State
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const autoCompletedRef = useRef(new Set());

  const [selectedDay, setSelectedDay] = useState(16);
  const [liveOverview, setLiveOverview] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const gridRef = useRef(null);

  const isGuest = Boolean(user?.isGuest);
  const headerAvatarSrc = resolveAvatarSrc(avatarId, user?.photoURL);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    if (isGuest || !user) return;
    try {
      const token = await user.getIdToken();
      const res = await fetchWithTimeout(`${BACKEND_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      }, 5000);
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch (err) {
      console.warn('Notifications fetch skipped:', err);
    }
  };

  const handleMarkAllRead = async () => {
    if (isGuest || !user) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    try {
      const token = await user.getIdToken();
      await fetch(`${BACKEND_URL}/api/notifications/read-all`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      emitSync(['notifications']);
    } catch (err) {
      console.warn('Mark read failed:', err);
    }
  };

  const fetchListings = async ({ silent = false } = {}) => {
    if (!silent) setLoadingListings(true);
    try {
      const res = await fetchWithTimeout(`${BACKEND_URL}/api/listings`, {}, 5000);
      if (res.ok) {
        const data = await res.json();
        setListings(data.listings || []);
      } else if (!silent) {
        setListings(FALLBACK_LISTINGS);
      }
    } catch (err) {
      if (!silent) {
        console.warn('Listings fetch failed, using fallback:', err);
        setListings(FALLBACK_LISTINGS);
      }
    } finally {
      if (!silent) setLoadingListings(false);
    }
  };

  const fetchBookings = async ({ silent = false } = {}) => {
    if (isGuest || !user) return [];
    if (!silent) setLoadingBookings(true);
    try {
      const token = await user.getIdToken();
      const res = await fetchWithTimeout(`${BACKEND_URL}/api/bookings`, {
        headers: { Authorization: `Bearer ${token}` },
      }, 5000);
      if (res.ok) {
        const data = await res.json();
        const nextBookings = data.bookings || [];
        setBookings(nextBookings);
        return nextBookings;
      }
    } catch (err) {
      if (!silent) console.warn('Bookings fetch failed:', err);
    } finally {
      if (!silent) setLoadingBookings(false);
    }
    return bookings;
  };

  const fetchOverview = async ({ silent = false } = {}) => {
    if (isGuest || !user) return;
    try {
      const token = await user.getIdToken();
      const [res, meRes] = await Promise.all([
        fetchWithTimeout(`${BACKEND_URL}/api/profile/me`, {
          headers: { Authorization: `Bearer ${token}` },
        }, 5000),
        fetchWithTimeout(`${BACKEND_URL}/api/me`, {
          headers: { Authorization: `Bearer ${token}` },
        }, 5000).catch(() => null),
      ]);

      if (res.status === 403 || meRes?.status === 403) {
        const errBody = await (res.status === 403 ? res : meRes).json().catch(() => ({}));
        if (String(errBody?.message || '').toLowerCase().includes('suspend')) {
          onAccountSuspended?.(errBody?.message || 'Your account has been suspended by an administrator.');
          return;
        }
      }

      if (meRes && meRes.ok) {
        const meData = await meRes.json().catch(() => ({}));
        const meStatus = String(
          meData?.user?.account_status || meData?.user?.status || meData?.user?.profile?.account_status || ''
        ).toUpperCase();
        if (meStatus === 'SUSPENDED' || meData?.user?.isSuspended) {
          onAccountSuspended?.('Your account has been suspended by an administrator.');
          return;
        }
      }

      if (res.ok) {
        const data = await res.json();
        const profStatus = String(
          data?.profile?.account_status || data?.account_status || data?.user?.account_status || ''
        ).toUpperCase();
        if (profStatus === 'SUSPENDED') {
          onAccountSuspended?.('Your account has been suspended by an administrator.');
          return;
        }
        setLiveOverview(data);
        if (data?.profile?.profile_image_url) {
          onAvatarUpdated?.(data.profile.profile_image_url);
        }
      }
    } catch (err) {
      if (!silent) console.error('Dashboard overview fetch skipped:', err);
    }
  };

  useEffect(() => {
    fetchListings();
    if (isGuest || !user) return;
    fetchBookings();
    fetchNotifications();
    fetchOverview();
  }, [user, isGuest]);

  // Real-time background & cross-module sync for all core dashboard streams
  useRealtimeSync(() => fetchListings({ silent: true }), {
    topics: ['listings', 'bookings'],
    intervalMs: 8000,
    enabled: true,
  });

  useRealtimeSync(
    async () => {
      await Promise.all([fetchBookings({ silent: true }), fetchNotifications()]);
    },
    {
      topics: ['bookings', 'notifications'],
      intervalMs: 5000,
      enabled: !isGuest && Boolean(user),
    }
  );

  useRealtimeSync(() => fetchOverview({ silent: true }), {
    topics: ['profile', 'bookings', 'listings'],
    intervalMs: 10000,
    enabled: !isGuest && Boolean(user),
  });

  // Silent revalidation whenever switching tabs so data is always fresh immediately
  useEffect(() => {
    if (activeTab === 'search' || activeTab === 'home') {
      fetchListings({ silent: true });
    }
    if (!isGuest && user) {
      if (activeTab === 'bookings' || activeTab === 'home') {
        fetchBookings({ silent: true });
        fetchNotifications();
      }
      if (activeTab === 'home' || activeTab === 'profile') {
        fetchOverview({ silent: true });
      }
    }
  }, [activeTab]);

  const handleBookingAction = async (bookingId, action, extraBody = {}) => {
    if (isGuest || !user) return;
    setUpdatingBookingId(bookingId);
    try {
      const token = await user.getIdToken();
      const existingBooking = bookings.find((b) => b.booking_id === bookingId);
      const payload = { action, ...extraBody };

      // When accepting a scheduled booking, preserve its scheduled start_time and compute end_time = start_time + duration
      if ((action === 'ACCEPT' || action === 'CONTINUE_TRIAL') && existingBooking) {
        const dur = Number(extraBody.duration_minutes || 60);
        const { startMs } = getBookingWindow(existingBooking, listings);
        if (startMs && !Number.isNaN(startMs)) {
          payload.start_time = new Date(startMs).toISOString();
          payload.end_time = new Date(startMs + dur * 60000).toISOString();
          saveStoredBookingWindow(bookingId, {
            start_time: payload.start_time,
            duration_minutes: dur,
          });
        }
      }

      const res = await fetch(`${BACKEND_URL}/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Action failed');
      }
      const [freshBookings] = await Promise.all([fetchBookings({ silent: true }), fetchNotifications()]);
      emitSync(['bookings', 'notifications', 'profile']);
      const target =
        freshBookings.find((b) => b.booking_id === bookingId) ||
        bookings.find((b) => b.booking_id === bookingId);

      // Auto-delist (pause) listing once it reaches the mentor's user-controlled daily cap
      let autoDelisted = false;
      let hitLimit = 0;
      if (
        target?.listing_id &&
        ['ACCEPT', 'COMPLETE', 'CONTINUE_TRIAL'].includes(action)
      ) {
        const listingObj = listings.find((l) => l.listing_id === target.listing_id) || {
          listing_id: target.listing_id,
          max_daily_sessions: target.max_daily_sessions,
        };
        const maxDaily = getListingDailyLimit(listingObj);
        const todayCount = countSessionsForListingOnDate(freshBookings, target.listing_id);
        const isListingOwner = target.role === 'TEACHER' || (localUserId && target.teacher_id === localUserId);
        if (maxDaily > 0 && todayCount >= maxDaily && isListingOwner) {
          hitLimit = maxDaily;
          try {
            const pauseRes = await fetch(`${BACKEND_URL}/api/listings/${target.listing_id}`, {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ status: 'PAUSED' }),
            });
            if (pauseRes.ok) {
              autoDelisted = true;
            }
          } catch (pauseErr) {
            console.warn('Auto-delist pause failed:', pauseErr);
          }
          await fetchListings({ silent: true });
          emitSync(['listings']);
        }
      }

      if (action === 'COMPLETE') {
        if (target) {
          setSettlementModal({
            booking: { ...target, status: 'COMPLETED' },
            step: 'payment',
          });
        }
        if (autoDelisted) {
          showToast(`Daily limit reached (${hitLimit}/${hitLimit} sessions today) — listing auto-delisted.`);
        }
      } else if (autoDelisted) {
        showToast(`Daily limit reached (${hitLimit}/${hitLimit} sessions today) — listing auto-delisted.`);
      } else {
        showToast(`Booking updated (${action.replace('_', ' ')})`);
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      setUpdatingBookingId(null);
    }
  };

  useEffect(() => {
    if (isGuest || !user || bookings.length === 0) return;
    for (const bk of bookings) {
      if (bk.status === 'ACTIVE' || bk.status === 'ACCEPTED') {
        const { startMs, endMs } = getBookingWindow(bk, listings);
        const hasStarted = !startMs || nowMs >= startMs;
        if (
          hasStarted &&
          endMs &&
          nowMs >= endMs &&
          !autoCompletedRef.current.has(bk.booking_id)
        ) {
          autoCompletedRef.current.add(bk.booking_id);
          handleBookingAction(bk.booking_id, 'COMPLETE');
        }
      }
    }
  }, [nowMs, bookings, isGuest, user]);

  const activeCatalog = listings.length > 0 ? listings : FALLBACK_LISTINGS;
  const myListings = useMemo(() => {
    if (!localUserId) return [];
    const deletedIds = new Set(readDeletedListingIds());
    return listings.filter(
      (l) => l.provider_id === localUserId && !deletedIds.has(l.listing_id) && l.status !== 'DELETED'
    );
  }, [listings, localUserId]);

  const dailySessionCounts = useMemo(() => {
    const todayKey = getLocalDateKey();
    const map = {};
    for (const b of bookings) {
      if (!b.listing_id) continue;
      if (!['ACCEPTED', 'ACTIVE', 'TRIAL_ACTIVE', 'COMPLETED'].includes(b.status)) continue;
      const refDate = b.start_time || b.created_at || b.updated_at || new Date();
      if (getLocalDateKey(refDate) === todayKey) {
        map[b.listing_id] = (map[b.listing_id] || 0) + 1;
      }
    }
    return map;
  }, [bookings]);

  const visibleSkills = useMemo(() => {
    const storedLimits = readStoredDailyLimits();
    const deletedIds = new Set(readDeletedListingIds());
    return activeCatalog.filter((item) => {
      if (deletedIds.has(item.listing_id)) return false;
      if (item.status && item.status !== 'ACTIVE') return false;
      const maxDaily = getListingDailyLimit(item, storedLimits);
      const usedToday = Math.max(
        Number(item.today_sessions_count || 0),
        dailySessionCounts[item.listing_id] || 0
      );
      if (maxDaily > 0 && usedToday >= maxDaily) return false;

      const matchCat = category === 'All' || (item.category_name || 'Other') === category;
      const matchTrial = !trialOnly || Boolean(item.trial_available);
      const q = globalSearch.trim().toLowerCase();
      const matchQuery =
        !q ||
        item.title?.toLowerCase().includes(q) ||
        item.skill_name?.toLowerCase().includes(q) ||
        item.provider_name?.toLowerCase().includes(q) ||
        item.category_name?.toLowerCase().includes(q);
      return matchCat && matchTrial && matchQuery;
    });
  }, [activeCatalog, dailySessionCounts, category, trialOnly, globalSearch]);

  useEffect(() => {
    if (activeTab !== 'search' || !gridRef.current) return;
    const tiles = gridRef.current.querySelectorAll('[data-tile]');
    const a = animate(tiles, {
      opacity: [0, 1],
      translateY: [18, 0],
      delay: stagger(60),
      duration: 500,
      ease: 'outExpo',
    });
    return () => a.cancel();
  }, [activeTab, category, trialOnly, globalSearch, visibleSkills.length]);

  const navItems = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'search', icon: Compass, label: 'Discover' },
    { id: 'bookings', icon: Calendar, label: 'Bookings' },
    { id: 'profile', icon: User, label: 'Profile' },
    ...(isAdmin ? [{ id: 'admin', icon: ShieldAlert, label: 'Admin' }] : []),
  ];

  const displayName =
    liveOverview?.profile?.full_name ||
    (isGuest ? 'Guest Explorer' : user?.displayName || user?.email?.split('@')[0] || 'Mentor');

  const teachSkills = liveOverview?.teachSkills || [];
  const learnSkills = liveOverview?.learnSkills || [];
  const suggestedPeers = liveOverview?.suggestedPeers || [];

  const featuredPeers = useMemo(() => {
    if (suggestedPeers.length > 0) return suggestedPeers.slice(0, 3);
    const seen = new Set();
    const fromListings = [];
    for (const l of listings) {
      if (!l.provider_id || l.provider_id === localUserId || seen.has(l.provider_id)) continue;
      seen.add(l.provider_id);
      fromListings.push({
        user_id: l.provider_id,
        full_name: l.provider_name || 'Peer Mentor',
        primary_skill: l.skill_name || l.title,
        teaching_rating: l.teaching_rating,
        profile_image_url: l.provider_avatar,
      });
      if (fromListings.length >= 3) break;
    }
    return fromListings;
  }, [suggestedPeers, listings, localUserId]);

  const mapStatusToCol = (status) => {
    if (status === 'REQUESTED') return 0;
    if (status === 'ACCEPTED' || status === 'ACTIVE') return 1;
    if (status === 'TRIAL_ACTIVE') return 2;
    if (status === 'COMPLETED') return 3;
    return -1;
  };

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (mapStatusToCol(b.status) === -1) return false;
      if (bookingRoleFilter !== 'ALL' && b.role !== bookingRoleFilter) return false;
      if (q) {
        const hay = `${b.listing_title || ''} ${b.skill_name || ''} ${b.teacher_name || ''} ${b.learner_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, bookingRoleFilter, bookingSearch]);

  const completedCount = Math.max(
    bookings.filter((b) => b.status === 'COMPLETED').length,
    liveOverview?.stats?.completed_sessions || 0
  );
  const activeCount = bookings.filter((b) =>
    ['REQUESTED', 'ACCEPTED', 'ACTIVE', 'TRIAL_ACTIVE'].includes(b.status)
  ).length;
  const totalSkillsCount = teachSkills.length + learnSkills.length;
  const upcomingBookings = bookings.filter((b) =>
    ['REQUESTED', 'ACCEPTED', 'ACTIVE', 'TRIAL_ACTIVE'].includes(b.status)
  );

  const calendarCells = [
    { d: 31, muted: true }, { d: 1 }, { d: 2 }, { d: 3 }, { d: 4 }, { d: 5 }, { d: 6 },
    { d: 7 }, { d: 8 }, { d: 9 }, { d: 10 }, { d: 11 }, { d: 12 }, { d: 13 },
    { d: 14 }, { d: 15 }, { d: 16 }, { d: 17 }, { d: 18 }, { d: 19 }, { d: 20 },
    { d: 21 }, { d: 22 }, { d: 23 }, { d: 24 }, { d: 25 }, { d: 26 }, { d: 27 },
    { d: 28 }, { d: 29 }, { d: 30 }, { d: 1, muted: true }, { d: 2, muted: true }, { d: 3, muted: true }, { d: 4, muted: true },
  ];

  return (
    <div className="min-h-screen w-full bg-[#f4f4f1] dark:bg-[#090a0f] text-slate-900 dark:text-white font-sans transition-colors duration-300 flex p-2 sm:p-4 md:p-5 gap-4 md:gap-6 pb-24 md:pb-5">
      {/* Toast Notification Banner */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-20 md:bottom-6 right-6 z-50 px-5 py-3 rounded-full bg-[#111318] text-white text-xs sm:text-sm font-bold shadow-2xl border border-white/15 flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-teal-400" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============================================================
          LEFT DARK ROUNDED SIDEBAR RAIL (Desktop)
         ============================================================ */}
      <aside className="hidden md:flex flex-col items-center w-[88px] lg:w-24 bg-[#111318] dark:bg-[#12141c] text-white rounded-[2rem] py-5 px-2.5 shrink-0 sticky top-5 h-[calc(100dvh-2.5rem)] max-h-[calc(100dvh-2.5rem)] overflow-hidden shadow-2xl shadow-black/15 border border-white/5 gap-3">
{/* Top Brand */}
        <div className="flex flex-col items-center gap-1.5 shrink-0 w-full pb-3 border-b border-white/10">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="w-14 h-14 rounded-2xl bg-white/10 hover:bg-white/15 flex items-center justify-center p-1.5 transition cursor-pointer"
            title="Gyaan2Gain Home"
          >
            <img
              src={logoMarkNoText}
              alt="Gyaan2Gain"
              className="w-full h-full object-contain"
            />
          </button>
          <span className="text-[16px] font-extrabold tracking-tight text-white leading-tight text-center">
            G<span className="text-[#5170FF]">2</span>G
          </span>
        </div>

        {/* Scroll-Safe Centered Nav Rail */}
        <nav className="flex-1 min-h-0 w-full overflow-y-auto flex flex-col items-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="my-auto flex flex-col items-center gap-3 w-full py-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className="group flex flex-col items-center justify-center gap-1.5 w-full cursor-pointer"
                >
                  <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 ${
                      isActive
                        ? 'bg-white text-[#111318] shadow-lg'
                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 2} />
                  </div>
                  <span
                    className={`text-[10px] font-semibold tracking-wide leading-none whitespace-nowrap transition-colors ${
                      isActive ? 'text-white' : 'text-gray-400 group-hover:text-gray-200'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Bottom Controls */}
        <div className="flex flex-col items-center gap-3 shrink-0 w-full pt-3 border-t border-white/10">
          <ThemeToggle className="w-11! h-11! bg-white/10! border-white/15! text-white! hover:bg-white/20!" />
          <button
            type="button"
            onClick={onLogout}
            className="flex flex-col items-center justify-center gap-1 w-full text-gray-400 hover:text-rose-400 transition-colors cursor-pointer"
            title="Logout"
          >
            <div className="w-11 h-11 rounded-full hover:bg-rose-500/15 flex items-center justify-center">
              <LogOut className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-semibold leading-none">Logout</span>
          </button>
        </div>
      </aside>

      {/* ============================================================
          MAIN WORKSPACE CANVAS
         ============================================================ */}
      <div className="flex-1 min-w-0 flex flex-col gap-5 max-w-[1440px] mx-auto">
        
        {/* Top Greeting, Search & "+ Offer a Skill" CTA Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 px-1 pt-1">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <img
              src={isDark ? logoDark : logoLight}
              alt="Gyaan2Gain"
              className="md:hidden h-7 sm:h-8 w-auto object-contain shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl md:text-[1.7rem] font-normal text-slate-800 dark:text-gray-200 tracking-tight truncate">
                Welcome back! <span className="font-extrabold text-slate-950 dark:text-white">{displayName}</span>
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 dark:text-gray-400 mt-0.5 truncate">
                Peer-to-peer skill exchange · Learn by doing, mentor what you know.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 ml-auto shrink-0">
            <button
              type="button"
              onClick={() => setCreateListingOpen(true)}
              className="px-3 sm:px-4 py-2 sm:py-2.5 rounded-full bg-teal-400 hover:bg-teal-300 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-1.5 shadow-sm transition cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" strokeWidth={2.8} />
              <span className="hidden xs:inline sm:inline">Offer a Skill</span>
              <span className="sm:hidden">Offer</span>
            </button>

            <div className="relative hidden lg:block w-56 xl:w-64">
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  if (activeTab === 'home' && e.target.value.trim()) setActiveTab('search');
                }}
                placeholder="Search skills, mentors..."
                className="w-full pl-5 pr-10 py-2.5 rounded-full bg-white dark:bg-[#141720] border border-slate-200/80 dark:border-white/10 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 focus:ring-teal-500/30 shadow-sm"
              />
              <Search className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2" />
            </div>

            <div className="md:hidden">
              <ThemeToggle />
            </div>

            {/* Notification Bell + Fully Responsive Alerts Panel */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  if (!notifOpen) fetchNotifications();
                }}
                className="relative w-10 h-10 rounded-full bg-white dark:bg-[#141720] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-gray-200 hover:bg-slate-50 transition shadow-sm cursor-pointer"
                title="Notifications & Session Alerts"
              >
                <Bell className="w-4 h-4" />
                {(notifications.some((n) => !n.is_read) ||
                  bookings.some(
                    (b) => b.status === 'COMPLETED' && (b.payment_status !== 'CONFIRMED' || !b.has_reviewed)
                  )) && (
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 absolute top-2 right-2 animate-pulse" />
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setNotifOpen(false)}
                      className="fixed inset-0 z-40 bg-black/25 sm:bg-transparent backdrop-blur-[1px] sm:backdrop-blur-none"
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.96 }}
                      className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 max-h-[75dvh] flex flex-col rounded-3xl bg-white dark:bg-[#141720] border border-slate-200 dark:border-white/15 shadow-2xl p-4 z-50 gap-3 overflow-hidden"
                    >
                      <div className="flex items-center justify-between px-1 shrink-0">
                        <span className="text-sm font-extrabold text-slate-950 dark:text-white">
                          Notifications & Alerts
                        </span>
                        <div className="flex items-center gap-2">
                          {notifications.some((n) => !n.is_read) && (
                            <button
                              type="button"
                              onClick={handleMarkAllRead}
                              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                            >
                              Mark all read
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setNotifOpen(false)}
                            className="sm:hidden w-7 h-7 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-500 dark:text-gray-300 cursor-pointer"
                            aria-label="Close notifications"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
                        {bookings
                          .filter(
                            (b) =>
                              b.status === 'COMPLETED' &&
                              (b.payment_status !== 'CONFIRMED' || !b.has_reviewed)
                          )
                          .map((bk) => {
                            const isTeacher = bk.role === 'TEACHER';
                            return (
                              <div
                                key={`pending-${bk.booking_id}`}
                                className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-2"
                              >
                                <p className="text-xs font-extrabold text-amber-800 dark:text-amber-200">
                                  {isTeacher
                                    ? `Session Ended · Confirm Payment & Rate Learner (${bk.learner_name})`
                                    : `Session Ended · Log Payment & Rate Mentor (${bk.teacher_name})`}
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {bk.payment_status !== 'CONFIRMED' && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setNotifOpen(false);
                                        setSettlementModal({ booking: bk, step: 'payment' });
                                      }}
                                      className="px-3 py-1 rounded-full bg-teal-400 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                                    >
                                      {isTeacher ? 'Confirm Receipt' : 'Log Payment'}
                                    </button>
                                  )}
                                  {!bk.has_reviewed && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setNotifOpen(false);
                                        setSettlementModal({ booking: bk, step: 'review' });
                                      }}
                                      className="px-3 py-1 rounded-full bg-[#111318] dark:bg-indigo-600 text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      Rate {isTeacher ? 'Learner' : 'Mentor'}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}

                        {notifications.length === 0 ? (
                          <p className="text-xs text-slate-400 text-center py-6">
                            No recent notifications.
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n.notification_id}
                              className={`p-3 rounded-2xl text-xs border ${
                                n.is_read
                                  ? 'bg-[#f8f8f6] dark:bg-white/[0.02] border-transparent opacity-75'
                                  : 'bg-indigo-500/10 border-indigo-500/20'
                              }`}
                            >
                              <p className="font-extrabold text-slate-900 dark:text-white">{n.title}</p>
                              <p className="text-slate-600 dark:text-gray-300 mt-0.5">{n.message}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="flex items-center gap-2 sm:gap-2.5 pl-1.5 sm:pl-3 pr-1.5 py-1 rounded-full bg-white dark:bg-[#141720] border border-slate-200/80 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 transition shadow-sm cursor-pointer"
            >
              <span className="hidden xl:block text-xs font-bold text-slate-800 dark:text-gray-200 max-w-[110px] truncate">
                {displayName}
              </span>
              <div className="w-8 h-8 rounded-full bg-[#e0f2fe] dark:bg-indigo-500/20 overflow-hidden flex items-center justify-center shrink-0">
                {headerAvatarSrc ? (
                  <img src={headerAvatarSrc} alt="Avatar" className="w-full h-full object-contain" />
                ) : (
                  <User className="w-4 h-4 text-indigo-600" />
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="md:hidden w-10 h-10 rounded-full bg-white dark:bg-[#141720] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-600 hover:text-rose-500 dark:text-gray-300 transition shadow-sm cursor-pointer"
              title="Logout"
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* ============================================================
            TAB VIEWS
           ============================================================ */}
        <main className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              {/* ======================================================
                  1. HOME DASHBOARD (Working Live Widgets Only)
                 ====================================================== */}
              {activeTab === 'home' && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                  <div className="xl:col-span-7 space-y-5">
                    {/* 3 Live KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div
                        onClick={() => setActiveTab('bookings')}
                        className="rounded-[1.75rem] bg-[#d9ebf4] dark:bg-sky-950/50 border border-sky-900/5 dark:border-sky-400/15 p-5 flex flex-col justify-between h-36 cursor-pointer hover:scale-[1.01] transition-transform"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700 dark:text-sky-200">
                            Sessions Completed
                          </span>
                          <span className="w-8 h-8 rounded-full bg-white/70 dark:bg-white/10 flex items-center justify-center text-slate-800 dark:text-sky-200">
                            <CheckCircle2 className="w-4 h-4" />
                          </span>
                        </div>
                        <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                          {String(completedCount).padStart(2, '0')}
                        </div>
                      </div>

                      <div
                        onClick={() => setActiveTab('bookings')}
                        className="rounded-[1.75rem] bg-[#e2e3f8] dark:bg-indigo-950/55 border border-indigo-900/5 dark:border-indigo-400/15 p-5 flex flex-col justify-between h-36 cursor-pointer hover:scale-[1.01] transition-transform"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700 dark:text-indigo-200">
                            Active & 48h Trials
                          </span>
                          <span className="w-8 h-8 rounded-full bg-white/70 dark:bg-white/10 flex items-center justify-center text-slate-800 dark:text-indigo-200">
                            <Flame className="w-4 h-4" />
                          </span>
                        </div>
                        <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                          {String(activeCount).padStart(2, '0')}
                        </div>
                      </div>

                      <div
                        onClick={() => setActiveTab('profile')}
                        className="rounded-[1.75rem] bg-[#f6e3f4] dark:bg-fuchsia-950/45 border border-fuchsia-900/5 dark:border-fuchsia-400/15 p-5 flex flex-col justify-between h-36 cursor-pointer hover:scale-[1.01] transition-transform"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700 dark:text-fuchsia-200">
                            Skills Mapped
                          </span>
                          <span className="w-8 h-8 rounded-full bg-white/70 dark:bg-white/10 flex items-center justify-center text-slate-800 dark:text-fuchsia-200">
                            <BookOpen className="w-4 h-4" />
                          </span>
                        </div>
                        <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                          {String(totalSkillsCount).padStart(2, '0')}
                        </div>
                      </div>
                    </div>

                    {/* Working Category Quick-Filters + Live Skill Listings */}
                    <div className="rounded-[1.85rem] bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 p-5 sm:p-6 space-y-5 shadow-sm">
                      <div className="flex items-center justify-between">
                        <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                          Explore Live Skills
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('search')}
                          className="w-8 h-8 rounded-full border border-slate-200 dark:border-white/15 flex items-center justify-center text-slate-700 dark:text-gray-200 hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
                          title="Explore All Skills"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        {[
                          { name: 'Design', bg: 'bg-[#f4f2ee] dark:bg-white/5', icon: Layers },
                          { name: 'Technology', bg: 'bg-[#e8e7fb] dark:bg-indigo-500/15', icon: BookOpen },
                          { name: 'Music', bg: 'bg-[#e5f6ea] dark:bg-emerald-500/15', icon: Sparkles },
                        ].map((cat) => {
                          const CatIcon = cat.icon;
                          return (
                            <button
                              key={cat.name}
                              type="button"
                              onClick={() => {
                                setCategory(cat.name);
                                setActiveTab('search');
                              }}
                              className={`${cat.bg} rounded-2xl p-3 flex flex-col items-center justify-center gap-2 hover:scale-[1.03] transition cursor-pointer`}
                            >
                              <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#111318] flex items-center justify-center text-slate-800 dark:text-white shadow-xs">
                                <CatIcon className="w-4 h-4" />
                              </div>
                              <span className="text-[11px] font-bold text-slate-800 dark:text-gray-200">
                                {cat.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {visibleSkills.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {visibleSkills.slice(0, 2).map((item, idx) => (
                            <div
                              key={item.listing_id}
                              onClick={() => setSelectedListing(item)}
                              className={`rounded-3xl ${
                                idx === 0
                                  ? 'bg-[#f7f4cf] dark:bg-amber-500/15'
                                  : 'bg-[#e3e2f5] dark:bg-indigo-500/15'
                              } p-4 flex items-center justify-between cursor-pointer hover:brightness-[0.98] transition`}
                            >
                              <div className="space-y-1.5 min-w-0 pr-2">
                                <div className="w-9 h-9 rounded-full bg-[#111318] text-white flex items-center justify-center">
                                  {idx === 0 ? <Layers className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
                                </div>
                                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white pt-1 truncate">
                                  {item.title}
                                </h3>
                                <p className="text-[11px] font-medium text-slate-600 dark:text-gray-300 truncate">
                                  {item.trial_available ? '48h Trial · ' : ''}
                                  {Number(item.price) === 0
                                    ? 'Peer Exchange'
                                    : `₹${Number(item.price).toFixed(0)}${formatPricingUnit(item.pricing_type)}`}
                                </p>
                                {(() => {
                                  const slots = getListingSchedule(item);
                                  if (slots.length === 0) return null;
                                  const first = slots[0];
                                  return (
                                    <p className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 truncate flex items-center gap-1">
                                      <Calendar className="w-3 h-3 shrink-0" />
                                      {new Date(`${first.date}T00:00:00`).toLocaleDateString([], { month: 'short', day: 'numeric' })} · {formatTime12h(first.start_time)}
                                      {slots.length > 1 ? ` (+${slots.length - 1})` : ''}
                                    </p>
                                  );
                                })()}
                              </div>
                              <span className="w-9 h-9 rounded-full border border-slate-900/15 dark:border-white/20 flex items-center justify-center text-slate-900 dark:text-white shrink-0">
                                <ArrowUpRight className="w-4 h-4" />
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Real Peer Mentors (Only shown when live mentors exist) */}
                    {featuredPeers.length > 0 && (
                      <div className="rounded-[1.85rem] bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 p-5 sm:p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                              Peer Mentors
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-gray-400">
                              Click any mentor to view their profile and scheduled listings
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab('search')}
                            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                          >
                            Discover →
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          {featuredPeers.map((mentor) => {
                            const mAvatar = resolveAvatarSrc(mentor.profile_image_url);
                            return (
                              <div
                                key={mentor.user_id}
                                onClick={() => setPublicMentor({ id: mentor.user_id, fallback: mentor })}
                                className="rounded-2xl bg-[#f8f8f6] dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/10 p-4 flex items-center gap-3.5 hover:border-indigo-400/50 transition cursor-pointer"
                              >
                                <div className="w-12 h-12 rounded-2xl bg-[#e0f2fe] dark:bg-indigo-500/20 overflow-hidden shrink-0 flex items-center justify-center">
                                  {mAvatar ? (
                                    <img src={mAvatar} alt={mentor.full_name} className="w-full h-full object-contain" />
                                  ) : (
                                    <User className="w-5 h-5 text-indigo-600" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                                    {mentor.full_name}
                                  </p>
                                  <p className="text-xs text-slate-500 dark:text-gray-400 truncate">
                                    {mentor.primary_skill || 'Skill Mentor'}
                                  </p>
                                  {Number(mentor.teaching_rating || 0) > 0 && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                                      ★ {Number(mentor.teaching_rating).toFixed(1)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* RIGHT COLUMN: Live Interactive Timetable + Upcoming Sessions */}
                  <div className="xl:col-span-5 space-y-5">
                    <HomeTimetableWidget
                      bookings={bookings}
                      myListings={myListings}
                      onOpenBookingsTimetable={() => {
                        setBookingViewMode('timetable');
                        setActiveTab('bookings');
                      }}
                      onSelectListing={(lst) => setSelectedListing(lst)}
                    />

                    <div className="space-y-3">
                      <div className="flex items-center justify-between px-1">
                        <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                          Upcoming Sessions
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('bookings')}
                          className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white cursor-pointer"
                        >
                          Manage →
                        </button>
                      </div>

                      {upcomingBookings.slice(0, 3).length > 0 ? (
                        upcomingBookings.slice(0, 3).map((bk, idx) => (
                          <div
                            key={bk.booking_id}
                            onClick={() => setActiveTab('bookings')}
                            className={`rounded-3xl ${
                              idx % 2 === 0 ? 'bg-[#d9ebf4] dark:bg-sky-950/55' : 'bg-[#e2e3f8] dark:bg-indigo-950/55'
                            } p-4 flex items-center gap-3.5 cursor-pointer hover:scale-[1.01] transition-transform`}
                          >
                            <div className="w-11 h-11 rounded-2xl bg-[#111318] text-white flex items-center justify-center shrink-0">
                              <Play className="w-4 h-4 fill-white" />
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                                {bk.listing_title}
                              </h4>
                              <p className="text-xs text-slate-600 dark:text-sky-200/80 truncate">
                                {bk.role === 'TEACHER' ? `Learner: ${bk.learner_name}` : `Mentor: ${bk.teacher_name}`} · {bk.status}
                              </p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div
                          onClick={() => setActiveTab('search')}
                          className="rounded-3xl bg-[#d9ebf4] dark:bg-sky-950/55 p-4 flex items-center gap-3.5 cursor-pointer"
                        >
                          <div className="w-11 h-11 rounded-2xl bg-[#111318] text-white flex items-center justify-center shrink-0">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                              No upcoming sessions yet
                            </h4>
                            <p className="text-xs text-slate-600 dark:text-sky-200/80">
                              Explore mentors or offer a skill to get started →
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ======================================================
                  2. LIVE DISCOVER TAB (Connected to GET /api/listings)
                 ====================================================== */}
              {activeTab === 'search' && (
                <div className="space-y-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#141720] rounded-[1.85rem] p-5 sm:p-6 border border-slate-200/70 dark:border-white/10">
                    <div className="space-y-3">
                      <div>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                          Discover Peer Mentors & Skills
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-gray-400 mt-1">
                          Book an instant session or evaluate fit with an optional 48-hour trial.
                        </p>
                      </div>

                      {/* Mobile & Tablet Search Input */}
                      <div className="relative lg:hidden w-full">
                        <input
                          type="text"
                          value={globalSearch}
                          onChange={(e) => setGlobalSearch(e.target.value)}
                          placeholder="Search skills, mentors, categories..."
                          className="w-full pl-4 pr-10 py-2.5 rounded-full bg-[#f4f4f1] dark:bg-white/[0.05] text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 focus:ring-teal-500/30"
                        />
                        <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {['All', 'Technology', 'Design', 'Music', 'Languages', 'Other'].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategory(cat)}
                          className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                            category === cat
                              ? 'bg-[#111318] text-white dark:bg-indigo-600'
                              : 'bg-[#f4f4f1] text-slate-600 hover:bg-slate-200 dark:bg-white/5 dark:text-gray-300'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => setTrialOnly(!trialOnly)}
                        className={`px-4 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                          trialOnly
                            ? 'bg-teal-400 border-teal-400 text-slate-950'
                            : 'border-slate-200 dark:border-white/15 text-slate-600 dark:text-gray-300'
                        }`}
                      >
                        48h Trial Only
                      </button>
                    </div>
                  </div>

                  {loadingListings ? (
                    <div className="py-16 flex justify-center">
                      <Loader size={38} />
                    </div>
                  ) : (
                    <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {visibleSkills.map((item, idx) => {
                        const mentorImg = resolveAvatarSrc(item.provider_avatar);
                        const cardPastel = CARD_PASTELS[idx % CARD_PASTELS.length];
                        const isMine = localUserId && item.provider_id === localUserId;
                        const maxDaily = getListingDailyLimit(item);
                        const usedToday = Math.max(
                          Number(item.today_sessions_count || 0),
                          dailySessionCounts[item.listing_id] || 0
                        );
                        const slotsLeftToday = maxDaily > 0 ? Math.max(0, maxDaily - usedToday) : null;
                        const itemSlots = getListingSchedule(item);

                        return (
                          <SpotlightCard
                            key={item.listing_id}
                            data-tile
                            className="rounded-[1.85rem]! p-6! bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 flex flex-col justify-between shadow-sm"
                            theme={isDark ? 'dark' : 'light'}
                            spotlightColor={isDark ? '#818cf8' : '#6366f1'}
                            intensity={0.18}
                          >
                            <div>
                              <div className={`${cardPastel} rounded-2xl p-4 mb-4 flex items-center justify-between`}>
                                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-white">
                                  {item.skill_name}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  {isMine && (
                                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                                      Your Listing
                                    </span>
                                  )}
                                  {item.trial_available && (
                                    <span className="px-2.5 py-0.5 rounded-full bg-[#111318] text-white text-[10px] font-bold">
                                      48h Trial
                                    </span>
                                  )}
                                  <span className="px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-white/10 text-slate-700 dark:text-gray-200 text-[10px] font-bold">
                                    {maxDaily === 0 ? 'Unlimited/day' : `${slotsLeftToday}/${maxDaily} left today`}
                                  </span>
                                </div>
                              </div>

                              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mb-1.5 line-clamp-1">
                                {item.title}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-gray-400 line-clamp-2 mb-3">
                                {stripMetaTag(item.description)}
                              </p>

                              {itemSlots.length > 0 && (
                                <div className="mb-4 p-2.5 rounded-xl bg-[#f8f8f6] dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/10 space-y-1.5">
                                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-300 flex items-center gap-1">
                                    <Calendar className="w-3 h-3" /> Fixed Schedule
                                  </span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {itemSlots.slice(0, 2).map((slot) => (
                                      <span
                                        key={slot.id}
                                        className="px-2 py-0.5 rounded-full bg-white dark:bg-white/10 text-[10px] font-bold text-slate-700 dark:text-gray-200 border border-slate-200/70 dark:border-white/10"
                                      >
                                        {new Date(`${slot.date}T00:00:00`).toLocaleDateString([], { month: 'short', day: 'numeric' })} · {formatTime12h(slot.start_time)}–{formatTime12h(slot.end_time)}
                                      </span>
                                    ))}
                                    {itemSlots.length > 2 && (
                                      <span className="text-[10px] font-bold text-slate-400 self-center">
                                        +{itemSlots.length - 2} more
                                      </span>
                                    )}
                                  </div>
                                </div>
                              )}

                              <div
                                className="flex items-center gap-2.5 mb-5 cursor-pointer group"
                                onClick={() =>
                                  setPublicMentor({
                                    id: item.provider_id,
                                    fallback: {
                                      full_name: item.provider_name,
                                      city: item.provider_city,
                                      profile_image_url: item.provider_avatar,
                                      teaching_rating: item.teaching_rating,
                                    },
                                  })
                                }
                              >
                                <div className="w-8 h-8 rounded-full bg-indigo-500/10 overflow-hidden shrink-0">
                                  {mentorImg && (
                                    <img
                                      src={mentorImg}
                                      alt={item.provider_name}
                                      className="w-full h-full object-contain"
                                    />
                                  )}
                                </div>

                                <div className="text-xs min-w-0">
                                  <p className="font-bold text-slate-800 dark:text-gray-200 truncate group-hover:text-indigo-600 transition">
                                    {item.provider_name}
                                  </p>
                                  <p className="text-slate-500 dark:text-gray-400 truncate">
                                    {item.provider_city || 'Remote'} · ★ {Number(item.teaching_rating || 4.8).toFixed(1)}
                                  </p>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-white/10">
                              <span className="text-base font-extrabold text-slate-900 dark:text-white">
                                {Number(item.price) === 0 ? 'Peer Exchange' : `₹${Number(item.price).toFixed(0)}`}
                                {Number(item.price) > 0 && (
                                  <span className="text-xs font-normal text-slate-500">
                                    {formatPricingUnit(item.pricing_type)}
                                  </span>
                                )}
                              </span>
                              <div className="flex items-center gap-2">
                                {!isMine && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReportTarget({
                                        reported_user_id: item.provider_id,
                                        listing_id: item.listing_id,
                                        label: item.title,
                                      })
                                    }
                                    title="Report Listing"
                                    className="p-2 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                                  >
                                    <Flag className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setSelectedListing(item)}
                                  className="px-4 py-2 rounded-full bg-[#111318] hover:bg-black dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer"
                                >
                                  {isMine ? 'View Listing' : 'Request Session'}
                                </button>
                              </div>
                            </div>
                          </SpotlightCard>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ======================================================
                  3. ENHANCED BOOKINGS, TIMETABLE & 48H TRIALS TAB
                 ====================================================== */}
              {activeTab === 'bookings' && (
                <div className="space-y-5">
                  <div className="bg-white dark:bg-[#141720] rounded-[1.85rem] p-6 border border-slate-200/70 dark:border-white/10 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div>
                        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                          Bookings & Session Timetable
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-gray-400 mt-1">
                          Switch between Board and Weekly Timetable to manage sessions as a mentor or learner.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {/* View Switcher: Board vs Interactive Timetable */}
                        <div className="flex items-center gap-1 bg-[#f4f4f1] dark:bg-white/5 p-1 rounded-full">
                          {[
                            { id: 'board', label: 'Board' },
                            { id: 'timetable', label: 'Timetable' },
                          ].map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => setBookingViewMode(v.id)}
                              className={`px-4 py-1.5 rounded-full text-xs font-extrabold transition cursor-pointer ${
                                bookingViewMode === v.id
                                  ? 'bg-teal-400 text-slate-950 shadow-sm'
                                  : 'text-slate-600 dark:text-gray-400'
                              }`}
                            >
                              {v.label}
                            </button>
                          ))}
                        </div>

                        {/* Role Filter */}
                        <div className="flex items-center gap-1 bg-[#f4f4f1] dark:bg-white/5 p-1 rounded-full">
                          {[
                            { id: 'ALL', label: 'All' },
                            { id: 'LEARNER', label: 'Learning' },
                            { id: 'TEACHER', label: 'Teaching' },
                          ].map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setBookingRoleFilter(f.id)}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                                bookingRoleFilter === f.id
                                  ? 'bg-[#111318] text-white dark:bg-indigo-600'
                                  : 'text-slate-600 dark:text-gray-400'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Quick Search & Live Summary Strip */}
                    {!isGuest && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-white/10">
                        <div className="relative flex-1 max-w-sm">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={bookingSearch}
                            onChange={(e) => setBookingSearch(e.target.value)}
                            placeholder="Filter by skill, title, or peer..."
                            className="w-full pl-10 pr-4 py-2 rounded-full bg-[#f4f4f1] dark:bg-white/[0.05] text-xs font-semibold text-slate-900 dark:text-white outline-none"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold">
                          <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                            Requested: {filteredBookings.filter((b) => mapStatusToCol(b.status) === 0).length}
                          </span>
                          <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                            Active: {filteredBookings.filter((b) => mapStatusToCol(b.status) === 1).length}
                          </span>
                          <span className="px-3 py-1 rounded-full bg-teal-500/15 text-teal-700 dark:text-teal-300">
                            Trial: {filteredBookings.filter((b) => mapStatusToCol(b.status) === 2).length}
                          </span>
                          <span className="px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                            Completed: {filteredBookings.filter((b) => mapStatusToCol(b.status) === 3).length}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {isGuest ? (
                    <div className="rounded-[2rem] bg-white dark:bg-[#141720] p-12 text-center space-y-4">
                      <p className="text-base font-bold">Sign in to view and manage your live bookings and 48-hour trials.</p>
                      <button
                        type="button"
                        onClick={onNavigateLogin}
                        className="px-7 py-3 rounded-full bg-[#111318] dark:bg-indigo-600 text-white text-sm font-bold cursor-pointer"
                      >
                        Sign In
                      </button>
                    </div>
                  ) : loadingBookings ? (
                    <div className="py-16 flex justify-center">
                      <Loader size={38} />
                    </div>
                  ) : bookingViewMode === 'timetable' ? (
                    <BookingsScheduleTimetable
                      bookings={filteredBookings}
                      myListings={myListings}
                      allListings={listings}
                      nowMs={nowMs}
                      formatLiveSessionTimer={(bk, t) => formatLiveSessionTimer(bk, t, listings)}
                      formatTrialCountdown={formatTrialCountdown}
                      updatingBookingId={updatingBookingId}
                      onBookingAction={handleBookingAction}
                      onOpenSettlement={(booking, step) => setSettlementModal({ booking, step })}
                      onReport={(target) => setReportTarget(target)}
                      onSelectListing={(lst) => setSelectedListing(lst)}
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
                      {BOOKING_COLUMNS.map((name, ci) => {
                        const items = filteredBookings.filter((b) => mapStatusToCol(b.status) === ci);
                        return (
                          <div
                            key={name}
                            className="rounded-[1.85rem] bg-white/80 dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 p-4 space-y-3"
                          >
                            <div className="flex items-center justify-between px-2 pt-1 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-gray-400">
                              <span>{name}</span>
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-white">
                                {items.length}
                              </span>
                            </div>

                            <div className="space-y-3 min-h-[12rem]">
                              {items.length === 0 ? (
                                <p className="text-xs text-slate-400 text-center py-8">No items</p>
                              ) : (
                                items.map((b) => {
                                  const isTeacher = b.role === 'TEACHER';
                                  const peerName = isTeacher ? b.learner_name : b.teacher_name;
                                  const busy = updatingBookingId === b.booking_id;
                                  const isPaymentDone = b.payment_status === 'CONFIRMED';
                                  const chosenDuration = sessionDurations[b.booking_id] || 60;

                                  return (
                                    <motion.div
                                      layout
                                      layoutId={`booking-${b.booking_id}`}
                                      key={b.booking_id}
                                      className="w-full text-left bg-[#f8f8f6] dark:bg-white/[0.04] p-4 rounded-2xl border border-slate-200/70 dark:border-white/10 space-y-3"
                                    >
                                      <div className="flex items-center justify-between gap-1">
                                        <span
                                          className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                                            isTeacher
                                              ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                                              : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                                          }`}
                                        >
                                          {isTeacher ? 'Teaching' : 'Learning'}
                                        </span>

                                        {b.booking_type === 'TRIAL' && b.status === 'TRIAL_ACTIVE' && (
                                          <span className="text-[10px] font-extrabold text-teal-600 dark:text-teal-400">
                                            {formatTrialCountdown(b.trial_end)}
                                          </span>
                                        )}

                                        {(b.status === 'ACCEPTED' || b.status === 'ACTIVE') && (() => {
                                          const timer = formatLiveSessionTimer(b, nowMs, listings);
                                          return (
                                            <span
                                              className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                                                timer.phase === 'scheduled'
                                                  ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                                                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                              }`}
                                            >
                                              <Clock className={`w-3 h-3 ${timer.phase === 'live' ? 'animate-spin' : ''}`} />
                                              {timer.label}
                                            </span>
                                          );
                                        })()}
                                      </div>

                                      <div>
                                        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white line-clamp-1">
                                          {b.listing_title}
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
                                          with <span className="font-semibold text-slate-700 dark:text-gray-200">{peerName}</span>
                                        </p>
                                        {(() => {
                                          const { startMs } = getBookingWindow(b, listings);
                                          if (!startMs) return null;
                                          return (
                                            <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-300 mt-1 flex items-center gap-1">
                                              <Calendar className="w-3 h-3 shrink-0" />
                                              {new Date(startMs).toLocaleString([], {
                                                weekday: 'short',
                                                month: 'short',
                                                day: 'numeric',
                                                hour: 'numeric',
                                                minute: '2-digit',
                                              })}
                                            </p>
                                          );
                                        })()}
                                        {stripMetaTag(b.learner_notes) && (
                                          <p className="text-[11px] italic text-slate-500 dark:text-gray-400 mt-1 line-clamp-2">
                                            “{stripMetaTag(b.learner_notes)}”
                                          </p>
                                        )}
                                        {(() => {
                                          const contact = getBookingContact(b, listings);
                                          if (!contact.phone && !contact.email) return null;
                                          return (
                                            <div className="flex flex-wrap items-center gap-2 pt-1.5 text-[11px] font-bold">
                                              {contact.phone && (
                                                <a
                                                  href={`tel:${contact.phone}`}
                                                  className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 hover:underline"
                                                >
                                                  <Phone className="w-3 h-3 shrink-0" /> {contact.phone}
                                                </a>
                                              )}
                                              {contact.email && (
                                                <a
                                                  href={`mailto:${contact.email}`}
                                                  className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-300 hover:underline truncate max-w-[180px]"
                                                >
                                                  <Mail className="w-3 h-3 shrink-0" /> {contact.email}
                                                </a>
                                              )}
                                            </div>
                                          );
                                        })()}
                                      </div>

                                      <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-white/10 text-xs font-bold">
                                        <span className="text-slate-900 dark:text-white">
                                          {Number(b.expected_amount) === 0
                                            ? 'Free Swap'
                                            : `₹${Number(b.expected_amount).toFixed(0)}`}
                                        </span>
                                        <div className="flex items-center gap-2">
                                          <span className="text-slate-400">{b.skill_name}</span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setReportTarget({
                                                reported_user_id: isTeacher ? b.learner_id : b.teacher_id,
                                                listing_id: b.listing_id,
                                                booking_id: b.booking_id,
                                                label: `${b.listing_title} (${peerName})`,
                                              })
                                            }
                                            title="Report Booking or User"
                                            className="text-slate-400 hover:text-rose-500 transition cursor-pointer"
                                          >
                                            <Flag className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>

                                      {b.status === 'REQUESTED' && isTeacher && (
                                        <div className="space-y-2 pt-1">
                                          <div className="flex items-center justify-between gap-2 text-[11px]">
                                            <span className="font-bold text-slate-500 dark:text-gray-400">Duration</span>
                                            <select
                                              value={chosenDuration}
                                              onChange={(e) =>
                                                setSessionDurations((prev) => ({
                                                  ...prev,
                                                  [b.booking_id]: Number(e.target.value),
                                                }))
                                              }
                                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#0d101d] border border-slate-200/70 dark:border-white/10 text-xs font-extrabold text-slate-900 dark:text-white outline-none"
                                            >
                                              <option value={30}>30 min</option>
                                              <option value={60}>60 min</option>
                                              <option value={90}>90 min</option>
                                              <option value={120}>120 min</option>
                                            </select>
                                          </div>
                                          <div className="grid grid-cols-2 gap-2">
                                            <button
                                              type="button"
                                              disabled={busy}
                                              onClick={() =>
                                                handleBookingAction(b.booking_id, 'ACCEPT', {
                                                  duration_minutes: chosenDuration,
                                                })
                                              }
                                              className="py-1.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                                            >
                                              Accept
                                            </button>
                                            <button
                                              type="button"
                                              disabled={busy}
                                              onClick={() => handleBookingAction(b.booking_id, 'REJECT')}
                                              className="py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 text-xs font-bold cursor-pointer"
                                            >
                                              Decline
                                            </button>
                                          </div>
                                        </div>
                                      )}

                                      {b.status === 'REQUESTED' && !isTeacher && (
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() => handleBookingAction(b.booking_id, 'CANCEL')}
                                          className="w-full py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 text-xs font-bold cursor-pointer"
                                        >
                                          Cancel Request
                                        </button>
                                      )}

                                      {b.status === 'TRIAL_ACTIVE' && (
                                        <div className="grid grid-cols-2 gap-2 pt-1">
                                          <button
                                            type="button"
                                            disabled={busy}
                                            onClick={() => handleBookingAction(b.booking_id, 'CONTINUE_TRIAL', { duration_minutes: 60 })}
                                            className="py-1.5 rounded-xl bg-[#111318] dark:bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                                          >
                                            Continue
                                          </button>
                                          <button
                                            type="button"
                                            disabled={busy}
                                            onClick={() => handleBookingAction(b.booking_id, 'CANCEL')}
                                            className="py-1.5 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300 text-xs font-bold cursor-pointer"
                                          >
                                            Cancel Trial
                                          </button>
                                        </div>
                                      )}

                                      {(b.status === 'ACCEPTED' || b.status === 'ACTIVE') && (() => {
                                        const timer = formatLiveSessionTimer(b, nowMs, listings);
                                        if (timer.phase === 'scheduled') {
                                          return (
                                            <button
                                              type="button"
                                              disabled={busy}
                                              onClick={() => handleBookingAction(b.booking_id, 'CANCEL')}
                                              className="w-full py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 text-xs font-bold cursor-pointer"
                                            >
                                              Cancel Session
                                            </button>
                                          );
                                        }
                                        return (
                                          <div className="grid grid-cols-3 gap-1.5 pt-1">
                                            <button
                                              type="button"
                                              disabled={busy}
                                              onClick={() => handleBookingAction(b.booking_id, 'COMPLETE')}
                                              className="col-span-2 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                                            >
                                              End & Settle
                                            </button>
                                            <button
                                              type="button"
                                              disabled={busy}
                                              onClick={() => handleBookingAction(b.booking_id, 'CANCEL')}
                                              className="py-1.5 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300 text-xs font-bold cursor-pointer"
                                            >
                                              Cancel
                                            </button>
                                          </div>
                                        );
                                      })()}

                                      {b.status === 'COMPLETED' && (
                                        <div className="space-y-1.5 pt-1">
                                          {!isPaymentDone ? (
                                            <button
                                              type="button"
                                              onClick={() => setSettlementModal({ booking: b, step: 'payment' })}
                                              className="w-full py-1.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                                            >
                                              {isTeacher ? 'Confirm Payment Received' : 'Log & Confirm Payment'}
                                            </button>
                                          ) : (
                                            <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-between px-1">
                                              <span>✓ Paid ₹{Number(b.actual_amount || 0).toFixed(0)} ({b.payment_method})</span>
                                            </div>
                                          )}

                                          {!b.has_reviewed ? (
                                            <button
                                              type="button"
                                              onClick={() => setSettlementModal({ booking: b, step: 'review' })}
                                              className="w-full py-1.5 rounded-xl bg-[#111318] dark:bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                                            >
                                              {isTeacher ? `Rate Learner (${b.learner_name})` : `Rate Mentor (${b.teacher_name})`}
                                            </button>
                                          ) : (
                                            <p className="text-[11px] font-semibold text-slate-400 px-1">
                                              ✓ Review submitted
                                            </p>
                                          )}
                                        </div>
                                      )}
                                    </motion.div>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ======================================================
                  4. REHAULED PROFILE TAB
                 ====================================================== */}
              {activeTab === 'profile' && (
                <ProfileTab
                  user={user}
                  onSignInClick={onNavigateLogin}
                  onAvatarUpdated={onAvatarUpdated}
                  onOpenCreateListing={() => setCreateListingOpen(true)}
                  onOpenMentorDrawer={(m) => setPublicMentor(m)}
                  onListingDeleted={(deletedId) => {
                    setListings((prev) => prev.filter((l) => l.listing_id !== deletedId));
                    fetchListings();
                  }}
                />
              )}

              {/* ======================================================
                  5. ADMIN MODERATION TAB (FR-60 TO FR-62)
                 ====================================================== */}
              {activeTab === 'admin' && isAdmin && (
                <AdminModerationTab user={user} onToast={showToast} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Create Service Listing Modal */}
      <CreateListingModal
        isOpen={createListingOpen}
        onClose={() => setCreateListingOpen(false)}
        user={user}
        teachSkills={teachSkills}
        onRequireSignIn={onNavigateLogin}
        onListingCreated={() => {
          fetchListings();
          showToast('Service listing published to Discover!');
          setActiveTab('search');
        }}
      />

      {/* Listing Detail & Booking Request Modal */}
      <ListingBookingModal
        listing={selectedListing}
        existingBookings={bookings}
        todaySessionsCount={
          selectedListing
            ? Math.max(
                Number(selectedListing.today_sessions_count || 0),
                dailySessionCounts[selectedListing.listing_id] || 0
              )
            : 0
        }
        onClose={() => setSelectedListing(null)}
        user={user}
        localUserId={localUserId}
        onRequireSignIn={onNavigateLogin}
        onBookingCreated={() => {
          fetchBookings();
          fetchNotifications();
          showToast('Booking request sent!');
          setActiveTab('bookings');
        }}
      />

      {/* Post-Session Offline Payment & Two-Way Rating Modal */}
      <PostSessionSettlementModal
        booking={settlementModal.booking}
        initialStep={settlementModal.step}
        onClose={() => setSettlementModal({ booking: null, step: 'payment' })}
        user={user}
        onCompleted={(msg) => {
          fetchBookings();
          fetchNotifications();
          showToast(msg);
        }}
      />

      {/* Safety Report Modal */}
      <ReportModal
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        user={user}
        onRequireSignIn={onNavigateLogin}
        onReported={(msg) => showToast(msg)}
      />

      {/* Public Mentor Profile Drawer */}
      <PublicMentorDrawer
        mentorId={publicMentor?.id}
        fallbackMentor={publicMentor?.fallback}
        onClose={() => setPublicMentor(null)}
        onSelectListing={(listing) => setSelectedListing(listing)}
        onReportUser={(target) => setReportTarget(target)}
      />

      {/* Mobile Floating Dark Pill Navigation */}
      <div className="md:hidden fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md bg-[#111318]/95 backdrop-blur-md text-white rounded-full shadow-2xl border border-white/10 flex justify-around items-center py-2 px-2 z-40">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-full text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                isActive ? 'bg-white text-[#111318]' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {isActive && <span className="truncate max-w-[72px]">{item.label}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ==========================================
// ROOT APP ROUTER
// ==========================================
export default function App() {
  const [route, setRoute] = useState(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      if (path.includes('login')) return 'login';
    }
    return 'landing';
  });
  const [user, setUser] = useState(null);
  const [localUserId, setLocalUserId] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuspended, setIsSuspended] = useState(false);
  const [suspensionReason, setSuspensionReason] = useState('');
  const [avatarId, setAvatarId] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const handlePopState = () => {
      if (window.location.pathname.includes('login')) {
        setRoute('login');
      } else if (window.location.pathname === '/' && route !== 'home') {
        setRoute('landing');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [route]);

  useEffect(() => {
    if (!auth) {
      setIsInitializing(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        try { sessionStorage.removeItem('g2g-guest-mode'); } catch {}
        setUser(currentUser);
        try {
          const idToken = await currentUser.getIdToken();
          const res = await fetchWithTimeout(
            `${BACKEND_URL}/api/me`,
            { headers: { Authorization: `Bearer ${idToken}` } },
            5000
          );

          if (window.location.pathname.includes('login')) {
            window.history.replaceState({}, '', '/' + (window.location.hash || ''));
          }

          if (res.ok) {
            const data = await res.json();
            if (data?.user?.id) {
              setLocalUserId(data.user.id);
            }
            setIsAdmin(Boolean(data?.user?.isAdmin));
            const acctStatus = String(
              data?.user?.account_status || data?.user?.status || data?.user?.profile?.account_status || ''
            ).toUpperCase();
            if (acctStatus === 'SUSPENDED' || data?.user?.isSuspended) {
              setIsSuspended(true);
              setSuspensionReason(data?.message || 'Your account has been suspended by Gyaan2Gain moderation.');
              setRoute('home');
            } else {
              setIsSuspended(false);
              setSuspensionReason('');
              if (data?.user?.profile?.profile_image_url) {
                setAvatarId(data.user.profile.profile_image_url);
              }
              if (data?.user?.hasProfile) {
                setRoute('home');
              } else {
                setRoute('onboarding');
              }
            }
          } else if (res.status === 403) {
            const errData = await res.json().catch(() => ({}));
            setIsSuspended(true);
            setSuspensionReason(errData?.message || 'Your account has been suspended by Gyaan2Gain moderation.');
            setRoute('home');
          } else {
            const creationTime = new Date(currentUser.metadata?.creationTime || 0).getTime();
            const lastSignInTime = new Date(currentUser.metadata?.lastSignInTime || 0).getTime();
            const isNewUser = Math.abs(creationTime - lastSignInTime) < 5000;

            setRoute(isNewUser ? 'onboarding' : 'home');
          }
        } catch (e) {
          console.error("Auth state check failed:", e);
          const creationTime = new Date(currentUser.metadata?.creationTime || 0).getTime();
          const lastSignInTime = new Date(currentUser.metadata?.lastSignInTime || 0).getTime();
          const isNewUser = Math.abs(creationTime - lastSignInTime) < 5000;

          setRoute(isNewUser ? 'onboarding' : 'home');
        }
      } else {
        let isStoredGuest = false;
        try {
          isStoredGuest = sessionStorage.getItem('g2g-guest-mode') === '1';
        } catch {
          // ignore
        }

        if (isStoredGuest) {
          setUser({ isGuest: true, name: 'Guest' });
          setLocalUserId(null);
          setIsAdmin(false);
          setRoute('home');
        } else {
          setUser(null);
          setLocalUserId(null);
          setIsAdmin(false);
          setAvatarId(null);
          setRoute((currentRoute) => {
            if (currentRoute === 'home' || currentRoute === 'onboarding') return 'landing';
            return currentRoute;
          });
        }
      }
      setIsInitializing(false);
    });

    return () => unsubscribe();
  }, []);

  const handleGuestLogin = () => {
    try {
      sessionStorage.setItem('g2g-guest-mode', '1');
    } catch {
      // ignore
    }
    setUser({ isGuest: true, name: 'Guest' });
    setLocalUserId(null);
    setIsAdmin(false);
    setRoute('home');
    if (window.location.pathname.includes('login')) {
      window.history.replaceState({}, '', '/' + (window.location.hash || '#home'));
    }
  };

  const navigateToLogin = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setRoute('login');
    window.history.pushState({}, '', '/login');
  };

  const handleLogout = async () => {
    if (auth && !user?.isGuest) {
      try { await signOut(auth); } 
      catch (error) { console.error("Error signing out", error); }
    }
    try {
      sessionStorage.removeItem('g2g-guest-mode');
      sessionStorage.removeItem('g2g-active-tab');
      sessionStorage.removeItem('g2g-booking-view');
      sessionStorage.removeItem('g2g-booking-role');
      sessionStorage.removeItem('g2g-profile-subtab');
    } catch {
      // ignore
    }
    setUser(null);
    setLocalUserId(null);
    setIsAdmin(false);
    setIsSuspended(false);
    setSuspensionReason('');
    setAvatarId(null);
    setRoute('landing');
    window.history.replaceState({}, '', '/');
  };

  if (isInitializing) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center bg-[#f4f4f1] dark:bg-[#090a0f]">
        <Loader size={44} />
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#f4f4f1] dark:bg-[#090a0f]">
      {route === 'landing' && (
        <LandingPage 
          onGetStarted={navigateToLogin} 
          onSignIn={navigateToLogin}
          onLogin={navigateToLogin}
          onSignUp={navigateToLogin}
        />
      )}
      
      {route === 'login' && (
        <LoginPage 
          onGuestLogin={handleGuestLogin} 
          onBack={() => {
            setRoute('landing');
            window.history.pushState({}, '', '/');
          }}
        />
      )}

      {route === 'onboarding' && (
        <OnboardingFlow 
          user={user} 
          onComplete={(chosenAvatar) => {
            if (chosenAvatar) setAvatarId(chosenAvatar);
            setRoute('home');
          }} 
          onLogout={handleLogout}
        />
      )}
      
      {route === 'home' && isSuspended && (
        <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#f4f4f1] dark:bg-[#090a0f]">
          <div className="w-full max-w-md rounded-[2rem] bg-white dark:bg-[#141720] border border-rose-500/25 p-8 sm:p-10 text-center shadow-2xl space-y-5">
            <div className="w-16 h-16 mx-auto rounded-3xl bg-rose-500/15 flex items-center justify-center text-rose-600 dark:text-rose-400">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[11px] font-extrabold uppercase tracking-wider">
                Account Suspended
              </span>
              <h1 className="text-2xl font-extrabold text-slate-950 dark:text-white">
                Access Temporarily Restricted
              </h1>
              <p className="text-sm text-slate-600 dark:text-gray-400 leading-relaxed">
                {suspensionReason || 'Your account has been suspended by Gyaan2Gain platform moderation due to a reported policy violation.'}
              </p>
              {user?.email && (
                <p className="text-xs font-bold text-slate-500 dark:text-gray-500 pt-1">
                  Account: {user.email}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-3.5 rounded-full bg-[#111318] dark:bg-rose-600 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>
      )}

      {route === 'home' && !isSuspended && (
        <MainApp
          user={user}
          localUserId={localUserId}
          isAdmin={isAdmin}
          avatarId={avatarId}
          onAvatarUpdated={setAvatarId}
          onAccountSuspended={(reason) => {
            setIsSuspended(true);
            setSuspensionReason(reason || 'Your account has been suspended by Gyaan2Gain moderation.');
          }}
          onLogout={handleLogout}
          onNavigateLogin={navigateToLogin}
        />
      )}
    </div>
  );
}