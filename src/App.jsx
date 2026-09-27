import React, { useState, useEffect, useRef } from 'react';
import { 
  Home, Search, Calendar, User, ArrowRight, BookOpen, 
  Users, Shield, LogOut, Phone, MessageSquare, CheckCircle, X
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, RecaptchaVerifier, signInWithPhoneNumber, 
  onAuthStateChanged, signOut 
} from 'firebase/auth';
//d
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

const LandingPage = ({ onGetStarted }) => {
  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-5%] w-[40vw] h-[40vw] bg-indigo-50/80 rounded-full blur-[80px]"></div>
        <div className="absolute bottom-[-10%] right-[-5%] w-[30vw] h-[30vw] bg-blue-50/80 rounded-full blur-[80px]"></div>
      </div>

      {/* Web Header */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex justify-between items-center z-10 relative">
        <div className="flex items-center gap-3 text-indigo-600 font-extrabold text-2xl tracking-tight">
          <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-md">
            <BookOpen className="w-6 h-6" />
          </div>
          <span>Gyaan2Gain</span>
        </div>
        <div className="flex items-center gap-6">
          <button className="hidden md:block text-gray-600 font-medium hover:text-indigo-600 transition">About</button>
          <button className="hidden md:block text-gray-600 font-medium hover:text-indigo-600 transition">How it Works</button>
          <button 
            onClick={onGetStarted} 
            className="px-6 py-2.5 bg-indigo-50 text-indigo-700 font-semibold rounded-xl hover:bg-indigo-100 transition-colors flex items-center gap-2"
          >
            Sign In <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Hero Section - Desktop Optimized */}
      <main className="flex-1 max-w-7xl mx-auto px-6 w-full relative z-10 flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-20 py-12 lg:py-24">
        
        {/* Left Content */}
        <div className="flex-1 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 text-indigo-700 font-semibold text-sm mb-8 border border-indigo-100">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
            </span>
            Beta Platform Live
          </div>
          
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold text-gray-900 leading-[1.1] mb-6 tracking-tight">
            Exchange skills. <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-blue-500">
              Elevate your craft.
            </span>
          </h1>
          
          <p className="text-gray-500 text-lg md:text-xl mb-10 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
            The ultimate peer-to-peer network. Teach what you know, learn what you don't. Connect with verified experts and ambitious learners globally.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
            <button 
              onClick={onGetStarted}
              className="w-full sm:w-auto px-8 py-4 bg-indigo-600 text-white font-bold rounded-2xl shadow-xl shadow-indigo-200 hover:shadow-indigo-300 hover:-translate-y-1 transition-all flex items-center justify-center gap-2"
            >
              <span>Get Started</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
          
          <div className="mt-10 flex items-center justify-center lg:justify-start gap-6 text-sm font-medium text-gray-400">
            <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-500" /> Free to join</div>
            <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-500" /> Verified users</div>
          </div>
        </div>

        {/* Right Feature Cards */}
        <div className="flex-1 w-full max-w-lg lg:max-w-xl relative">
          <div className="absolute inset-0 bg-gradient-to-tr from-indigo-100 to-blue-50 rounded-[3rem] transform rotate-3 scale-105 -z-10 shadow-inner"></div>
          
          <div className="bg-white/80 backdrop-blur-xl p-8 md:p-10 rounded-[3rem] shadow-2xl border border-white space-y-6 relative z-10">
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-3xl p-6 text-white shadow-xl transform -translate-y-6 md:-translate-x-6">
              <div className="flex justify-between items-start mb-4">
                <BookOpen className="w-8 h-8 text-indigo-400" />
                <span className="bg-white/10 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border border-white/20">Featured Skill</span>
              </div>
              <h3 className="text-2xl font-bold mb-1">Full-Stack Web Dev</h3>
              <p className="text-gray-400 text-sm">Taught by Alex M. • 4.9 ★</p>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-4 p-4 rounded-2xl hover:bg-gray-50 transition border border-transparent hover:border-gray-100">
                <div className="bg-blue-100 p-3 rounded-xl"><Users className="w-6 h-6 text-blue-600" /></div>
                <div>
                  <h4 className="font-bold text-gray-900">Direct Connections</h4>
                  <p className="text-gray-500 text-sm mt-1">Book 1-on-1 sessions securely through our platform.</p>
                </div>
              </div>
              <div className="flex items-start gap-4 p-4 rounded-2xl hover:bg-gray-50 transition border border-transparent hover:border-gray-100">
                <div className="bg-green-100 p-3 rounded-xl"><Shield className="w-6 h-6 text-green-600" /></div>
                <div>
                  <h4 className="font-bold text-gray-900">Trusted Community</h4>
                  <p className="text-gray-500 text-sm mt-1">Every user is verified to ensure quality and safety.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

const LoginPage = ({ onLoginSuccess, onGuestLogin, onBack }) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('PHONE'); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const confirmationResultRef = useRef(null);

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
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 font-sans">
      <div id="recaptcha-container"></div>
      
      <div className="w-full max-w-md">
        <button onClick={onBack} className="mb-6 flex items-center gap-2 text-gray-500 hover:text-gray-900 font-medium transition-colors">
          <ArrowRight className="w-4 h-4 rotate-180" /> Back
        </button>

        <div className="bg-white rounded-3xl shadow-xl shadow-gray-200/50 p-8 md:p-10 border border-gray-100">
          <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mb-6 text-indigo-600">
            <Phone className="w-8 h-8" />
          </div>

          <h2 className="text-3xl font-extrabold text-gray-900 mb-2">
            {step === 'PHONE' ? "Sign In" : "Verify OTP"}
          </h2>
          <p className="text-gray-500 mb-8">
            {step === 'PHONE' 
              ? "Use your phone number to securely log in or create an account." 
              : `Code sent to ${phoneNumber}`}
          </p>

          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm mb-6 border border-red-100 flex items-center gap-2">
              <X className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {step === 'PHONE' ? (
            <form onSubmit={handleSendOtp} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Phone Number</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">+91</span>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder="99999 99999"
                    className="w-full pl-14 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:bg-white outline-none transition-all text-lg font-medium"
                  />
                </div>
              </div>
              <button 
                type="submit" disabled={loading}
                className="w-full bg-indigo-600 text-white font-bold py-4 rounded-xl shadow-md hover:bg-indigo-700 active:scale-[0.98] transition-all disabled:opacity-70 flex justify-center"
              >
                {loading ? <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" /> : "Continue"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">6-Digit Code</label>
                <div className="relative">
                  <MessageSquare className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    maxLength={6}
                    className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:bg-white outline-none transition-all text-xl font-bold tracking-[0.5em] text-center"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button 
                  type="button" onClick={() => setStep('PHONE')}
                  className="px-6 py-4 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-all"
                >
                  Edit
                </button>
                <button 
                  type="submit" disabled={loading}
                  className="flex-1 bg-indigo-600 text-white font-bold py-4 rounded-xl shadow-md hover:bg-indigo-700 transition-all disabled:opacity-70 flex justify-center"
                >
                  {loading ? <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" /> : "Verify Code"}
                </button>
              </div>
            </form>
          )}

          <div className="mt-8 pt-6 border-t border-gray-100">
            <button 
              onClick={onGuestLogin}
              className="w-full bg-white text-gray-700 border-2 border-gray-200 font-bold py-3.5 rounded-xl hover:bg-gray-50 transition-all"
            >
              Continue as Guest
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const MainApp = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('home');
  
  const navItems = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'search', icon: Search, label: 'Discover' },
    { id: 'bookings', icon: Calendar, label: 'Bookings' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans pb-24 md:pb-0">
      
      {/* Desktop Header Navigation */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 md:h-20 flex items-center justify-between">
          <div className="flex items-center gap-2 text-indigo-600 font-extrabold text-xl">
            <BookOpen className="w-6 h-6" />
            <span className="hidden sm:block">Gyaan2Gain</span>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-2">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-semibold transition-all ${
                    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  <Icon className="w-4 h-4" /> {item.label}
                </button>
              )
            })}
          </nav>

          {/* User Profile */}
          <div className="flex items-center gap-4">
            <div className="hidden md:block text-right">
              <div className="text-sm font-bold text-gray-900">
                {user?.isGuest ? 'Guest User' : (user?.phoneNumber || 'Verified User')}
              </div>
            </div>
            <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-700 font-bold border border-indigo-200">
              <User className="w-5 h-5" />
            </div>
            <button 
              onClick={onLogout}
              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-8">
        {activeTab === 'home' && (
          <div className="h-[60vh] flex flex-col items-center justify-center text-center max-w-xl mx-auto">
            <div className="w-24 h-24 bg-white shadow-sm border border-gray-100 rounded-[2rem] flex items-center justify-center mb-8 rotate-3">
              <BookOpen className="w-12 h-12 text-indigo-300 -rotate-3" />
            </div>
            <h3 className="text-3xl font-extrabold text-gray-900 mb-4">Welcome to your Dashboard</h3>
            <p className="text-gray-500 text-lg mb-8 leading-relaxed">
              Your personalized feed is currently empty. Start exploring skills or create your first service listing to get noticed.
            </p>
            <button 
              onClick={() => setActiveTab('search')}
              className="bg-gray-900 text-white font-bold py-3.5 px-8 rounded-xl shadow-lg hover:bg-gray-800 transition-colors"
            >
              Explore Skills
            </button>
          </div>
        )}
        
        {activeTab === 'search' && (
          <div>
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">Discover</h2>
                <p className="text-gray-500 mt-1">Find the perfect mentor or skill to learn.</p>
              </div>
              <div className="hidden md:flex gap-2">
                <select className="bg-white border border-gray-200 rounded-lg px-4 py-2 font-medium text-gray-700 outline-none">
                  <option>All Categories</option>
                  <option>Technology</option>
                  <option>Design</option>
                </select>
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all cursor-pointer group">
                  <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center mb-4 text-indigo-600 group-hover:scale-110 transition-transform">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-lg text-gray-900 mb-1">Skill Example {i}</h3>
                  <p className="text-gray-500 text-sm mb-4 line-clamp-2">Learn fundamentals and advanced techniques from verified professionals.</p>
                  <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-50">
                    <span className="text-sm font-bold text-gray-900">₹500 <span className="text-gray-400 font-normal">/hr</span></span>
                    <span className="text-indigo-600 font-semibold text-sm">View details</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'bookings' && (
           <div className="h-[60vh] flex flex-col items-center justify-center text-center">
              <Calendar className="w-16 h-16 text-gray-300 mb-4" />
              <h3 className="text-2xl font-bold text-gray-900 mb-2">No active bookings</h3>
              <p className="text-gray-500">When you schedule a session, it will appear here.</p>
           </div>
        )}
      </main>

      {/* Floating Bottom Navigation Dock (Mobile Only) */}
      <div className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-sm bg-gray-900 text-white rounded-2xl shadow-2xl flex justify-around p-2 z-50">
        {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center w-16 py-2 transition-all ${
                  isActive ? 'text-white' : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 w-8 h-1 bg-indigo-500 rounded-b-full shadow-[0_0_8px_rgba(99,102,241,0.8)]"></span>
                )}
                <Icon className={`w-6 h-6 mb-1 ${isActive ? 'translate-y-0.5' : ''} transition-transform`} />
                <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
              </button>
            )
          })}
      </div>
    </div>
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
      <div className="w-full min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Render full-width application based on route
  return (
    <div className="w-full min-h-screen bg-white">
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