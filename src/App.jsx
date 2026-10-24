import React, { useState, useEffect, useRef } from 'react';
import { 
  Home, Search, Calendar, User, ArrowRight, BookOpen, 
  LogOut, Lock, X
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut 
} from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { animate, stagger } from 'animejs';
import LandingPage from './landing/LandingPage.jsx';
import Page from './ui/Page.jsx';
import AnimatedTabs from './ui/AnimatedTabs.jsx';
import Loader from './ui/Loader.jsx';
import SpotlightCard from './reactbits/SpotlightCard.jsx';
import StarBorder from './reactbits/StarBorder.jsx';
import BlurText from './reactbits/BlurText.jsx';
import ThemeToggle from './ui/ThemeToggle.jsx';
import { useTheme } from './ui/theme.jsx';

// Asset Imports
import logoLight from './assets/Gyan2Gain_light.png';
import logoDark from './assets/Gyan2Gain_dark.png';
import gyaanAnimation from './assets/gyaan2gain.gif';

// TODO: Replace with your actual Firebase config from Project Settings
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

const BACKEND_URL = "https://your-backend-url.onrender.com";

const LoginPage = ({ onLoginSuccess, onGuestLogin, onBack }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { isDark } = useTheme(); // Hook to check current mode

  const syncWithBackend = async (user) => {
    try {
      const idToken = await user.getIdToken();
      await fetch(`${BACKEND_URL}/api/me`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${idToken}` }
      });
    } catch (backendErr) {
      console.warn("Backend not reachable. Proceeding with Firebase auth only.");
    }
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    if (!email || !password || password.length < 6) {
      setError("Please enter a valid email and a password (min 6 chars).");
      return;
    }
    setError('');
    setLoading(true);

    try {
      let result;
      if (isSignUp) {
        result = await createUserWithEmailAndPassword(auth, email, password);
      } else {
        result = await signInWithEmailAndPassword(auth, email, password);
      }
      await syncWithBackend(result.user);
      onLoginSuccess(result.user);
    } catch (err) {
      console.error(err);
      setError(err.message.replace("Firebase: ", ""));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError('');
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await syncWithBackend(result.user);
      onLoginSuccess(result.user);
    } catch (err) {
      console.error(err);
      setError(err.message.replace("Firebase: ", ""));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[100dvh] w-full bg-white dark:bg-[#05060b] overflow-hidden font-sans text-slate-900 dark:text-white transition-colors duration-300 relative">
      
      {/* Left Side - Full Cover Animation Panel (Hidden on Mobile) */}
      <div className="hidden lg:flex flex-col justify-between w-[45%] relative overflow-hidden shrink-0 p-10 xl:p-12 shadow-[20px_0_40px_rgba(0,0,0,0.1)] z-30">
         {/* Full bleed background animation */}
         <img 
           src={gyaanAnimation} 
           alt="Gyaan2Gain Experience" 
           className="absolute inset-0 w-full h-full object-cover z-0" 
         />
         {/* Gradient Overlay for text readability */}
         <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/70 via-indigo-950/30 to-indigo-950/90 dark:from-[#05060b]/80 dark:via-[#05060b]/50 dark:to-[#05060b]/95 z-0 pointer-events-none"></div>
         
         <div className="z-10 flex items-center gap-2 text-white/90 hover:text-white transition-colors cursor-pointer w-fit drop-shadow-md" onClick={onBack}>
           <ArrowRight className="w-4 h-4 rotate-180" />
           <span className="text-sm font-semibold tracking-wide uppercase">Back to Home</span>
         </div>

         <div className="z-10 mt-auto drop-shadow-lg">
           <p className="text-sm text-white/80 font-medium tracking-wide">Global knowledge sharing made simple – online mentorships for you.</p>
         </div>
      </div>

      {/* Right Side - Auth Panel (Responsive to full width on mobile) */}
      <div className="w-full lg:w-[55%] h-full flex flex-col relative z-20 transition-colors duration-300">
        
        {/* Header strictly for Theme Toggle now */}
        <div className="w-full px-6 py-6 md:px-10 lg:px-16 flex justify-end items-center shrink-0">
           <div className="flex items-center gap-4">
             <ThemeToggle />
           </div>
        </div>

        {/* Mobile Back Button (Only shows when left panel is hidden) */}
        <button onClick={onBack} className="lg:hidden absolute top-8 left-6 flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-slate-800 dark:text-gray-500 dark:hover:text-white transition-colors uppercase tracking-wider">
          <ArrowRight className="w-4 h-4 rotate-180" /> Back
        </button>

{/* Form Container - Center aligned vertically */}
        <div className="flex-1 flex flex-col justify-center items-center px-6 sm:px-12 w-full max-w-md mx-auto -mt-10">
          <div className="w-full relative flex flex-col items-center lg:items-start">
            
{/* Dynamic Logo specifically inside the form area - Centered for all screen sizes */}
            <div className="w-full flex justify-center mb-8">
              <img 
                src={isDark ? logoDark : logoLight} 
                alt="Gyaan2Gain" 
                className="h-20 md:h-24 w-auto drop-shadow-sm object-contain" 
              />
            </div>
            
            <h2 className="text-3xl sm:text-[2.25rem] font-bold text-slate-900 dark:text-white mb-2 tracking-tight text-center w-full">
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
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email or Username"
                  className="w-full px-6 py-3.5 bg-transparent text-slate-900 placeholder-slate-400 border border-slate-200 rounded-full focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 dark:text-white dark:border-white/10 dark:placeholder-gray-500 dark:focus:border-indigo-500 outline-none transition-all text-sm font-medium hover:border-slate-300 dark:hover:border-white/20 shadow-sm"
                />
              </div>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full px-6 py-3.5 bg-transparent text-slate-900 placeholder-slate-400 border border-slate-200 rounded-full focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 dark:text-white dark:border-white/10 dark:placeholder-gray-500 dark:focus:border-indigo-500 outline-none transition-all text-sm font-medium hover:border-slate-300 dark:hover:border-white/20 shadow-sm pr-12"
                />
                <button type="button" className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors">
                  <Lock className="w-4 h-4" />
                </button>
              </div>

              {!isSignUp && (
                 <div className="flex justify-end pt-1 pb-1 w-full">
                   <button type="button" className="text-[13px] font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors">
                     Forgot password?
                   </button>
                 </div>
              )}

              <div className="pt-2">
                <button type="submit" disabled={loading} className="w-full relative flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-sky-500 text-white text-base font-bold rounded-full shadow-xl shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transition-all disabled:opacity-70 disabled:hover:translate-y-0 duration-300">
                  {loading ? <Loader size={20} color="#ffffff" /> : (
                    <>
                      <ArrowRight className="w-5 h-5 absolute left-6 opacity-0" />
                      <span className="flex-1 flex justify-center items-center gap-2">
                         {isSignUp ? "Sign Up" : "Sign In"} <ArrowRight className="w-4 h-4 font-bold" />
                      </span>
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
                className="w-full flex items-center justify-center gap-3 px-6 py-3.5 bg-white text-slate-700 font-bold text-sm rounded-full border border-slate-200 hover:bg-slate-50 transition-all dark:bg-transparent dark:text-white dark:border-white/10 dark:hover:bg-white/5 shadow-sm"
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
            
            {/* Cleaned up action links */}
            <div className="mt-8 flex flex-col items-center gap-3 w-full">
              <div className="text-sm font-medium text-slate-500 dark:text-gray-400 text-center">
                {isSignUp ? "Already have an account?" : "Don't have an account?"}{' '}
                <button 
                  type="button"
                  onClick={() => setIsSignUp(!isSignUp)} 
                  className="font-bold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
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

        {/* Footer */}
        <div className="w-full px-6 py-6 md:px-10 lg:px-16 flex justify-between items-center shrink-0 text-[10px] sm:text-xs font-semibold text-slate-400 dark:text-gray-600">
           <span>© 2024-2026 Gyaan2Gain Inc.</span>
           <div className="flex gap-4 sm:gap-8">
             <button className="hover:text-slate-600 dark:hover:text-gray-400 transition-colors">Contact Us</button>
             <button className="hover:text-slate-600 dark:hover:text-gray-400 transition-colors flex items-center gap-1">English <span><ArrowRight className="w-2 h-2 rotate-90 opacity-70"/></span></button>
           </div>
        </div>
      </div>
    </div>
  );
};

const BOOKING_COLUMNS = ['Requested', 'Accepted', 'Trial · 48h', 'Completed'];
const SAMPLE_BOOKINGS = [
  { id: 1, col: 0, skill: 'Maths tutoring', who: 'Aarav S.', price: '₹300/hr' },
  { id: 2, col: 0, skill: 'Logo design', who: 'Meera K.', price: '₹500/hr' },
  { id: 3, col: 1, skill: 'Guitar basics', who: 'Kabir R.', price: '₹250/hr' },
  { id: 4, col: 2, skill: 'React help', who: 'Ishaan P.', price: '₹400/hr' },
  { id: 5, col: 3, skill: 'Sketching', who: 'Nisha T.', price: '₹200/hr' },
];

const PANEL = 'rounded-[2rem] border border-indigo-900/10 bg-white/70 backdrop-blur-xl shadow-2xl shadow-indigo-300/50 dark:border-white/10 dark:bg-white/[0.035] dark:shadow-indigo-950/30';
const TILE = 'rounded-2xl! p-5! cursor-pointer group';

const MainApp = ({ user, onLogout }) => {
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState('home');
  const [category, setCategory] = useState('All Categories');
  const [bookings, setBookings] = useState(SAMPLE_BOOKINGS);
  const stageRef = useRef(null);
  const gridRef = useRef(null);
  const floatRef = useRef(null);
  const advance = (id) => setBookings(list => list.map(b => b.id === id ? { ...b, col: (b.col + 1) % BOOKING_COLUMNS.length } : b));
  const skills = [1, 2, 3, 4, 5, 6, 7, 8].map(i => ({ i, category: i % 2 ? 'Technology' : 'Design' }));
  const visibleSkills = skills.filter(s => category === 'All Categories' || s.category === category);

  const navItems = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'search', icon: Search, label: 'Discover' },
    { id: 'bookings', icon: Calendar, label: 'Bookings' },
  ];

  useEffect(() => {
    if (activeTab !== 'search' || !gridRef.current) return;
    const tiles = gridRef.current.querySelectorAll('[data-tile]');
    const a = animate(tiles, { opacity: [0, 1], translateY: [22, 0], scale: [0.96, 1], delay: stagger(70), duration: 650, ease: 'outExpo' });
    return () => a.cancel();
  }, [activeTab, category]);

  useEffect(() => {
    if (activeTab !== 'home' || !floatRef.current) return;
    const a = animate(floatRef.current, { translateY: [-7, 7], rotate: [-3, 3], duration: 2600, ease: 'inOutSine', loop: true, alternate: true });
    return () => a.cancel();
  }, [activeTab]);

  return (
    <Page surfaceRef={stageRef} beamPosition={0.64} intensity={1.35} spill={0.25} className="flex flex-col pb-24 md:pb-0">
      <header className="bg-white/70 backdrop-blur-xl border-b border-slate-900/10 dark:bg-[#05060b]/55 dark:border-white/10 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 md:h-20 flex items-center justify-between">
          <div className="flex items-center gap-2 text-indigo-600 font-extrabold text-xl dark:text-indigo-400">
            <img src={isDark ? logoDark : logoLight} alt="Gyaan2Gain" className="h-8 w-auto drop-shadow-sm object-contain" />
          </div>

          <nav className="hidden md:block">
            <AnimatedTabs tabs={navItems.map(n => ({ id: n.id, label: n.label, icon: <n.icon className="w-4 h-4" /> }))} activeTab={activeTab} onChange={setActiveTab} />
          </nav>

          <div className="flex items-center gap-3 md:gap-4">
            <ThemeToggle />
            <div className="hidden md:block text-right">
              <div className="text-sm font-bold text-slate-900 dark:text-white max-w-[150px] truncate">
                {user?.isGuest ? 'Guest User' : (user?.displayName || user?.email || 'Verified User')}
              </div>
            </div>
            <div className="w-10 h-10 bg-indigo-500/10 rounded-full flex items-center justify-center text-indigo-600 font-bold border border-indigo-500/25 dark:bg-indigo-500/20 dark:text-indigo-200 dark:border-indigo-300/30 overflow-hidden">
               {user?.photoURL ? (
                <img src={user.photoURL} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <User className="w-5 h-5" />
              )}
            </div>
            <button 
              onClick={onLogout}
              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-500/10 dark:text-gray-400 dark:hover:text-red-400 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 pt-16 md:pt-24 pb-12">
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.28 }}>
            
            {activeTab === 'home' && (
              <div ref={stageRef} className={`${PANEL} min-h-[52vh] flex flex-col items-center justify-center text-center px-6 py-16 mx-auto max-w-3xl`}>
                <div ref={floatRef} className="w-24 h-24 bg-white border border-slate-900/10 shadow-lg shadow-indigo-300/60 rounded-[2rem] dark:bg-white/[0.06] dark:border-white/15 dark:shadow-indigo-900/40 flex items-center justify-center mb-8">
                  <BookOpen className="w-12 h-12 text-indigo-600 dark:text-indigo-300" />
                </div>
                <h3 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4 dark:text-white">
                  <BlurText text="Welcome to your Dashboard" delay={90} className="justify-center" />
                </h3>
                <p className="text-slate-600 text-lg mb-10 dark:text-gray-400 leading-relaxed max-w-xl">
                  Your personalized feed is currently empty. Start exploring skills or create your first service listing to get noticed.
                </p>
                <StarBorder as="button" onClick={() => setActiveTab('search')} radius={12} duration={5} color={isDark ? "#818cf8" : "#4f46e5"} theme={isDark ? "dark" : "light"}
                  className="font-bold py-3.5 px-8">
                  Explore Skills
                </StarBorder>
              </div>
            )}

            {activeTab === 'search' && (
              <div>
                <div className="flex justify-between items-end mb-16">
                  <div>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Discover</h2>
                    <p className="text-slate-700 mt-1 dark:text-gray-300 [text-shadow:0_0_14px_#eef0ff,0_0_4px_#eef0ff] dark:[text-shadow:0_0_14px_#05060b,0_0_4px_#05060b]">Find the perfect mentor or skill to learn.</p>
                  </div>
                  <div className="hidden md:flex gap-2">
                    <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-white border border-slate-300 rounded-lg px-4 py-2 font-medium text-slate-800 outline-none dark:bg-white/[0.06] dark:border-white/10 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500">
                      <option className="bg-white text-slate-900 dark:bg-gray-900 dark:text-white">All Categories</option>
                      <option className="bg-white text-slate-900 dark:bg-gray-900 dark:text-white">Technology</option>
                      <option className="bg-white text-slate-900 dark:bg-gray-900 dark:text-white">Design</option>
                    </select>
                  </div>
                </div>

                <div ref={stageRef} className={`${PANEL} p-5 md:p-8`}>
                  <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {visibleSkills.map(({ i }) => (
                      <SpotlightCard key={i} data-tile className={TILE} theme={isDark ? "dark" : "light"} spotlightColor={isDark ? "#818cf8" : "#6366f1"} intensity={0.22}>
                        <div className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/25 rounded-xl flex items-center justify-center mb-4 text-indigo-600 dark:bg-indigo-500/15 dark:border-indigo-300/20 dark:text-indigo-300 group-hover:scale-110 transition-transform">
                          <BookOpen className="w-6 h-6" />
                        </div>
                        <h3 className="font-bold text-lg text-slate-900 mb-1 dark:text-white">Skill Example {i}</h3>
                        <p className="text-slate-600 text-sm mb-4 dark:text-gray-400 line-clamp-2">Learn fundamentals and advanced techniques from verified professionals.</p>
                        <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-900/10 dark:border-white/10">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">₹500 <span className="text-slate-500 dark:text-gray-500 font-normal">/hr</span></span>
                          <span className="text-indigo-600 font-semibold text-sm dark:text-indigo-300">View details</span>
                        </div>
                      </SpotlightCard>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'bookings' && (
              <div>
                <div className="mb-16">
                  <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Bookings</h2>
                  <p className="text-slate-700 mt-1 dark:text-gray-300 [text-shadow:0_0_14px_#eef0ff,0_0_4px_#eef0ff] dark:[text-shadow:0_0_14px_#05060b,0_0_4px_#05060b]">Track every session from request to review.</p>
                </div>
                <div ref={stageRef} className={`${PANEL} p-5 md:p-8`}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {BOOKING_COLUMNS.map((name, ci) => {
                      const items = bookings.filter(b => b.col === ci);
                      return (
                        <div key={name}>
                          <div className="flex items-center justify-between mb-3 px-1 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-500">
                            <span>{name}</span><span>{items.length}</span>
                          </div>
                          <div className="space-y-4 min-h-[8rem]">
                            {items.map(b => (
                              <motion.button layout layoutId={`booking-${b.id}`} transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                                key={b.id} onClick={() => advance(b.id)}
                                className="w-full text-left bg-white p-5 rounded-2xl border border-slate-900/10 shadow-sm hover:shadow-md hover:border-indigo-400/50 dark:bg-white/[0.05] dark:border-white/10 dark:hover:bg-white/[0.09] dark:hover:border-indigo-300/30 transition-colors">
                                <h3 className="font-bold text-lg text-slate-900 mb-1 dark:text-white">{b.skill}</h3>
                                <p className="text-slate-600 text-sm mb-4 dark:text-gray-400">with {b.who}</p>
                                <span className="text-sm font-bold text-slate-900 dark:text-white">{b.price}</span>
                              </motion.button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <div className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-sm bg-white/90 backdrop-blur border border-slate-900/10 text-slate-900 rounded-2xl shadow-2xl shadow-indigo-300/60 dark:bg-gray-900/90 dark:border-white/10 dark:text-white flex justify-around p-2 z-50">
        {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center w-16 py-2 transition-all ${
                  isActive ? 'text-indigo-700 dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:text-gray-400 dark:hover:text-gray-200'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 w-8 h-1 bg-indigo-500 rounded-b-full shadow-[0_0_8px_rgba(99,102,241,0.6)]"></span>
                )}
                <Icon className={`w-6 h-6 mb-1 ${isActive ? 'translate-y-0.5' : ''} transition-transform`} />
                <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
              </button>
            )
          })}
      </div>
    </Page>
  );
};

export default function App() {
  const [route, setRoute] = useState('landing');
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    if (!auth) {
      setIsInitializing(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setRoute('home');
      } else {
        setUser(null);
        if (route === 'home' && !user?.isGuest) setRoute('landing');
      }
      setIsInitializing(false);
    });

    return () => unsubscribe();
  }, [route]);

  const handleGuestLogin = () => {
    setUser({ isGuest: true, name: 'Guest' });
    setRoute('home');
  };

  const handleLogout = async () => {
    if (auth && !user?.isGuest) {
      try { await signOut(auth); } 
      catch (error) { console.error("Error signing out", error); }
    }
    setUser(null);
    setRoute('landing');
  };

  if (isInitializing) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center bg-[#eaecff] dark:bg-[#09090b]">
        <Loader size={44} />
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#eaecff] dark:bg-[#09090b]">
      {route === 'landing' && <LandingPage onGetStarted={() => setRoute('login')} />}
      
      {route === 'login' && (
        <LoginPage 
          onLoginSuccess={(u) => { setUser(u); setRoute('home'); }} 
          onGuestLogin={handleGuestLogin} 
          onBack={() => setRoute('landing')}
        />
      )}
      
      {route === 'home' && (
        <MainApp user={user} onLogout={handleLogout} />
      )}
    </div>
  );
}