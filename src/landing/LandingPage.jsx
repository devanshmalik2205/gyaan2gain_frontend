import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Users, Shield, CheckCircle } from 'lucide-react';
import Page from '../ui/Page.jsx';
import ShinyText from '../reactbits/ShinyText.jsx';
import ShinyButton from '../evilbuttons/ShinyButton.jsx';
import GlassButton from '../evilbuttons/GlassButton.jsx';
import logoMark from '../assets/logo-mark.png';
import ThemeToggle from '../ui/ThemeToggle.jsx';
import { useTheme } from '../ui/theme.jsx';

// Same content, buttons and tiles as before. Only the backdrop (cursor-reactive light beam)
// and a few text colours (so they read on the dark backdrop) are different.
export default function LandingPage({ onGetStarted }) {
  const { isDark } = useTheme();
  const cardRef = useRef(null);
  const [wide, setWide] = useState(() => window.innerWidth >= 1024);
  useEffect(() => {
    const on = () => setWide(window.innerWidth >= 1024);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  return (
    <Page surfaceRef={cardRef} beamPosition={wide ? 0.84 : 0.72} intensity={1.35} spill={0.25} className="flex flex-col">

      {/* Web Header */}
      <header className="w-full max-w-7xl mx-auto px-6 md:px-10 py-8 flex justify-between items-center z-10 relative">
        <div className="flex items-center gap-3 text-indigo-600 font-extrabold text-2xl dark:text-indigo-400 tracking-tight">
          <img src={logoMark} alt="Gyaan2Gain" className="h-11 w-auto" />
          <span className="text-slate-900 dark:text-white">Gyaan<span className="text-sky-500 dark:text-sky-400">2</span>Gain</span>
        </div>
        <div className="flex items-center gap-4 md:gap-8">
          <ThemeToggle />
          <button className="hidden md:block text-slate-800 font-medium hover:text-indigo-600 dark:text-white dark:hover:text-indigo-200 transition [text-shadow:0_0_14px_#eef0ff,0_0_4px_#eef0ff] dark:[text-shadow:0_0_14px_#05060b,0_0_4px_#05060b]">About</button>
          <button className="hidden md:block text-slate-800 font-medium hover:text-indigo-600 dark:text-white dark:hover:text-indigo-200 transition [text-shadow:0_0_14px_#eef0ff,0_0_4px_#eef0ff] dark:[text-shadow:0_0_14px_#05060b,0_0_4px_#05060b]">How it Works</button>
          <GlassButton onClick={onGetStarted} className="text-sm">Sign In <ArrowRight className="w-4 h-4" /></GlassButton>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-7xl mx-auto px-6 md:px-10 w-full relative z-10 flex flex-col lg:flex-row items-center justify-center gap-16 lg:gap-16 xl:gap-24 pt-16 pb-24 lg:pt-28 lg:pb-32">

        {/* Left Content */}
        <div className="flex-[1.25] text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 text-indigo-700 font-semibold text-sm mb-10 border border-indigo-200 shadow-sm dark:bg-indigo-50 dark:border-indigo-100">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
            </span>
            Beta Platform Live
          </div>

          <h1 className="text-5xl md:text-6xl lg:text-[3.4rem] xl:text-[4rem] font-extrabold text-slate-900 leading-[1.1] dark:text-white mb-8 tracking-tight">
            Exchange skills. <br/>
            <ShinyText text="Elevate your craft." color={isDark ? "#8b8cff" : "#4f46e5"} shineColor={isDark ? "#ffffff" : "#a5b4fc"} speed={3.2} />
          </h1>

          <p className="text-slate-700 text-lg md:text-xl dark:text-gray-300 mb-12 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
            The ultimate peer-to-peer network. Teach what you know, learn what you don't. Connect with verified experts and ambitious learners globally.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
            <ShinyButton onClick={onGetStarted} className="w-full sm:w-auto text-base font-bold" faceClassName="justify-center px-8 py-3.5">
              <span>Get Started</span>
              <ArrowRight className="w-5 h-5" />
            </ShinyButton>
          </div>

          <div className="mt-12 flex items-center justify-center lg:justify-start gap-6 text-sm font-medium text-slate-600 dark:text-gray-400">
            <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-600 dark:text-green-500" /> Free to join</div>
            <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-600 dark:text-green-500" /> Verified users</div>
          </div>
        </div>

        {/* Right Feature Card: dark glass panel, same treatment as the dashboard welcome card */}
        <div className="flex-1 w-full max-w-lg lg:max-w-xl relative mt-8 lg:mt-24">
          <div ref={cardRef} className="relative z-10 rounded-[2.5rem] border border-indigo-900/10 bg-white/90 backdrop-blur-xl shadow-2xl shadow-indigo-300/60 dark:border-white/10 dark:bg-[#0e0f16]/95 dark:shadow-indigo-950/40 p-8 md:p-10 space-y-6">
            <div className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white dark:bg-none shadow-lg shadow-indigo-200/60 p-6 text-slate-900 transform dark:border-white/15 dark:bg-white/[0.06] dark:shadow-indigo-900/40 dark:text-white -translate-y-6 md:-translate-x-6">
              <div className="flex justify-between items-start mb-4">
                <BookOpen className="w-8 h-8 text-indigo-600 dark:text-indigo-300" />
                <span className="bg-indigo-500/10 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border border-indigo-500/20 dark:bg-white/10 dark:text-white dark:border-white/20">Featured Skill</span>
              </div>
              <h3 className="text-2xl font-bold mb-1 text-slate-900 dark:text-white">Full-Stack Web Dev</h3>
              <p className="text-slate-600 dark:text-gray-400 text-sm">Taught by Alex M. • 4.9 ★</p>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-4 p-4 rounded-2xl hover:bg-indigo-50/70 transition border border-transparent hover:border-indigo-100 dark:hover:bg-white/5 dark:hover:border-white/10">
                <div className="bg-blue-500/10 border border-blue-500/25 p-3 rounded-xl dark:bg-blue-500/15 dark:border-blue-400/20"><Users className="w-6 h-6 text-blue-600 dark:text-blue-300" /></div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">Direct Connections</h4>
                  <p className="text-slate-600 text-sm mt-1 dark:text-gray-400">Book 1-on-1 sessions securely through our platform.</p>
                </div>
              </div>
              <div className="flex items-start gap-4 p-4 rounded-2xl hover:bg-indigo-50/70 transition border border-transparent hover:border-indigo-100 dark:hover:bg-white/5 dark:hover:border-white/10">
                <div className="bg-emerald-500/10 border border-emerald-500/25 p-3 rounded-xl dark:bg-green-500/15 dark:border-green-400/20"><Shield className="w-6 h-6 text-emerald-600 dark:text-green-300" /></div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">Trusted Community</h4>
                  <p className="text-slate-600 text-sm mt-1 dark:text-gray-400">Every user is verified to ensure quality and safety.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </Page>
  );
}
