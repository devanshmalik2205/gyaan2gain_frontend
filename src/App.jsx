import React, { useState, useEffect, useRef } from 'react';
import { 
  Home, Search, Calendar, User, ArrowRight, BookOpen, 
  LogOut, Phone, MessageSquare, X
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, RecaptchaVerifier, signInWithPhoneNumber, 
  onAuthStateChanged, signOut 
} from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { animate, stagger } from 'animejs';
import LandingPage from './landing/LandingPage.jsx';
import Page from './ui/Page.jsx';
import AnimatedTabs from './ui/AnimatedTabs.jsx';
import Loader from './ui/Loader.jsx';
import ShinyButton from './evilbuttons/ShinyButton.jsx';
import GlassButton from './evilbuttons/GlassButton.jsx';
import logoMark from './assets/logo-mark.png';
import SpotlightCard from './reactbits/SpotlightCard.jsx';
import StarBorder from './reactbits/StarBorder.jsx';
import BlurText from './reactbits/BlurText.jsx';
import ThemeToggle from './ui/ThemeToggle.jsx';
import { useTheme } from './ui/theme.jsx';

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
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('PHONE'); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const confirmationResultRef = useRef(null);
  const cardRef = useRef(null);

  // Initialize invisible reCAPTCHA for Firebase Auth
  useEffect(() => {
    if (auth && !window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        'size': 'invisible',
        'callback': () => { /* reCAPTCHA solved */ }
      });
    }
  }, []);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!phoneNumber || phoneNumber.length < 10) {
      setError("Enter a valid phone number.");
      return;
    }
    setError('');
    setLoading(true);

    try {
      const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+91${phoneNumber}`;
      const appVerifier = window.recaptchaVerifier;
      
      const confirmationResult = await signInWithPhoneNumber(auth, formattedPhone, appVerifier);
      confirmationResultRef.current = confirmationResult;
      setStep('OTP');
    } catch (err) {
      console.error(err);
      setError("Failed to send OTP. Ensure your domain is authorized in Firebase.");
      // Reset reCAPTCHA on error
      if(window.recaptchaVerifier) window.recaptchaVerifier.render().then(widgetId => grecaptcha.reset(widgetId));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp || otp.length < 6) {
      setError("Enter the 6-digit code.");
      return;
    }
    setError('');
    setLoading(true);

    try {
      const result = await confirmationResultRef.current.confirm(otp);
      const user = result.user;
      const idToken = await user.getIdToken();
      
      // Connect to backend (if running)
      try {
        await fetch(`${BACKEND_URL}/api/me`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${idToken}` }
        });
      } catch (backendErr) {
        console.warn("Backend not reachable. Proceeding with Firebase auth only.");
      }

      onLoginSuccess(user);
    } catch (err) {
      console.error(err);
      setError("Invalid OTP code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Page backdrop="ribbon" className="flex flex-col items-center justify-center p-6">
      <div id="recaptcha-container"></div>
      <ThemeToggle className="absolute top-5 right-5 md:top-8 md:right-10 z-20" />

      <div className="w-full max-w-md relative z-10 mt-24">
        <button onClick={onBack} className="mb-6 flex items-center gap-2 text-slate-800 font-medium transition-colors hover:text-indigo-600 dark:text-white dark:hover:text-indigo-200 [text-shadow:0_0_14px_#eef0ff,0_0_4px_#eef0ff] dark:[text-shadow:0_0_14px_#05060b,0_0_4px_#05060b]">
          <ArrowRight className="w-4 h-4 rotate-180" /> Back
        </button>

        <motion.div ref={cardRef} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }}
          className="bg-white/85 backdrop-blur-xl rounded-3xl shadow-2xl shadow-indigo-300/60 p-8 md:p-10 border border-indigo-900/10 dark:bg-[#0b0d16]/80 dark:shadow-indigo-950/40 dark:border-white/10">
          <div className="w-16 h-16 bg-indigo-500/10 border border-indigo-500/25 rounded-2xl flex items-center justify-center mb-6 text-indigo-600 dark:bg-indigo-500/15 dark:border-indigo-300/20 dark:text-indigo-300">
            <Phone className="w-8 h-8" />
          </div>

          <h2 className="text-3xl font-extrabold text-slate-900 mb-2 dark:text-white">
            {step === 'PHONE' ? "Sign In" : "Verify OTP"}
          </h2>
          <p className="text-slate-600 mb-8 dark:text-gray-400">
            {step === 'PHONE' 
              ? "Use your phone number to securely log in or create an account." 
              : `Code sent to ${phoneNumber}`}
          </p>

          {error && (
            <div className="bg-red-50 text-red-700 p-4 rounded-xl text-sm mb-6 border border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-400/20 flex items-center gap-2">
              <X className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {step === 'PHONE' ? (
            <form onSubmit={handleSendOtp} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2 dark:text-gray-300">Phone Number</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-medium dark:text-gray-500">+91</span>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder="99999 99999"
                    className="w-full pl-14 pr-4 py-3.5 bg-white text-slate-900 placeholder-slate-400 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-400 dark:bg-white/5 dark:text-white dark:placeholder-gray-500 dark:border-white/10 dark:focus:bg-white/10 outline-none transition-all text-lg font-medium"
                  />
                </div>
              </div>
              <ShinyButton type="submit" disabled={loading} fullWidth className="text-base font-bold" faceClassName="py-3.5">
                {loading ? <Loader size={24} color="#ffffff" /> : "Continue"}
              </ShinyButton>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2 dark:text-gray-300">6-Digit Code</label>
                <div className="relative">
                  <MessageSquare className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-gray-500" />
                  <input
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    maxLength={6}
                    className="w-full pl-12 pr-4 py-3.5 bg-white text-slate-900 placeholder-slate-400 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-400 dark:bg-white/5 dark:text-white dark:placeholder-gray-500 dark:border-white/10 dark:focus:bg-white/10 outline-none transition-all text-xl font-bold tracking-[0.5em] text-center"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button 
                  type="button" onClick={() => setStep('PHONE')}
                  className="px-6 py-4 bg-slate-900/5 text-slate-700 font-bold rounded-xl hover:bg-slate-900/10 dark:bg-white/10 dark:text-gray-200 dark:hover:bg-white/15 transition-all"
                >
                  Edit
                </button>
                <ShinyButton type="submit" disabled={loading} fullWidth className="flex-1 text-base font-bold" faceClassName="py-3.5">
                  {loading ? <Loader size={24} color="#ffffff" /> : "Verify Code"}
                </ShinyButton>
              </div>
            </form>
          )}

          <div className="mt-8 pt-6 border-t border-slate-900/10 dark:border-white/10">
            <GlassButton full onClick={onGuestLogin}>Continue as Guest</GlassButton>
          </div>
        </motion.div>
      </div>
    </Page>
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

// Shared panel the waterfall lands on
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

  // anime.js: tiles rise in one after another whenever the Discover grid changes
  useEffect(() => {
    if (activeTab !== 'search' || !gridRef.current) return;
    const tiles = gridRef.current.querySelectorAll('[data-tile]');
    const a = animate(tiles, { opacity: [0, 1], translateY: [22, 0], scale: [0.96, 1], delay: stagger(70), duration: 650, ease: 'outExpo' });
    return () => a.cancel();
  }, [activeTab, category]);

  // anime.js: gentle float on the Home icon
  useEffect(() => {
    if (activeTab !== 'home' || !floatRef.current) return;
    const a = animate(floatRef.current, { translateY: [-7, 7], rotate: [-3, 3], duration: 2600, ease: 'inOutSine', loop: true, alternate: true });
    return () => a.cancel();
  }, [activeTab]);

  return (
    <Page surfaceRef={stageRef} beamPosition={0.64} intensity={1.35} spill={0.25} className="flex flex-col pb-24 md:pb-0">

      {/* Desktop Header Navigation */}
      <header className="bg-white/70 backdrop-blur-xl border-b border-slate-900/10 dark:bg-[#05060b]/55 dark:border-white/10 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 md:h-20 flex items-center justify-between">
          <div className="flex items-center gap-2 text-indigo-600 font-extrabold text-xl dark:text-indigo-400">
            <img src={logoMark} alt="Gyaan2Gain" className="h-9 w-auto" />
            <span className="hidden sm:block text-slate-900 dark:text-white">Gyaan<span className="text-sky-500 dark:text-sky-400">2</span>Gain</span>
          </div>

          {/* Desktop Nav Links: SmoothUI animated tabs */}
          <nav className="hidden md:block">
            <AnimatedTabs tabs={navItems.map(n => ({ id: n.id, label: n.label, icon: <n.icon className="w-4 h-4" /> }))} activeTab={activeTab} onChange={setActiveTab} />
          </nav>

          {/* User Profile */}
          <div className="flex items-center gap-3 md:gap-4">
            <ThemeToggle />
            <div className="hidden md:block text-right">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {user?.isGuest ? 'Guest User' : (user?.phoneNumber || 'Verified User')}
              </div>
            </div>
            <div className="w-10 h-10 bg-indigo-500/10 rounded-full flex items-center justify-center text-indigo-600 font-bold border border-indigo-500/25 dark:bg-indigo-500/20 dark:text-indigo-200 dark:border-indigo-300/30">
              <User className="w-5 h-5" />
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

      {/* Main Content Area */}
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
                  <p className="text-slate-700 mt-1 dark:text-gray-300 [text-shadow:0_0_14px_#eef0ff,0_0_4px_#eef0ff] dark:[text-shadow:0_0_14px_#05060b,0_0_4px_#05060b]">Track every session from request to review. Sample bookings shown. Click a card to move it along.</p>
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

      {/* Floating Bottom Navigation Dock (Mobile Only) */}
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
  const [route, setRoute] = useState('landing'); // Simple state router: 'landing' | 'login' | 'home'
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
      <div className="w-full min-h-screen flex items-center justify-center bg-[#eaecff] dark:bg-[#05060b]">
        <Loader size={44} />
      </div>
    );
  }

  // Render full-width application based on route
  return (
    <div className="w-full min-h-screen bg-[#eaecff] dark:bg-[#05060b]">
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