import { useState, useRef } from 'react';
import {
  ArrowRight, ArrowLeft, ArrowUpRight, Play, Plus, Minus,
  Check, Sparkles, BookOpen, Clock, Wallet, ShieldCheck,
  Repeat, MapPin, Star, Menu, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import logoMark from '../assets/logo-mark.png';
import logoMarkNoText from '../assets/Gyan2Gain_no_text.png';
import ThemeToggle from '../ui/ThemeToggle.jsx';
import { useTheme } from '../ui/theme.jsx';
import { PROFILE_AVATARS, resolveAvatarSrc } from '../utils/profileAvatars.js';

// ==========================================
// DATA CALIBRATED TO GYAAN2GAIN
// ==========================================

const HERO_CHARACTERS = [
  { id: 'svg:Afterclap-2.svg', name: 'Aarav', shape: 'rounded-full bg-[#b892ff]' },
  { id: 'svg:OSLO-4.svg', name: 'Priya', shape: 'rounded-t-full rounded-b-3xl bg-[#ff9b7a]' },
  { id: 'svg:Funny Bunny-3.svg', name: 'Kabir', shape: 'rounded-[2.5rem] bg-[#ffd166]' },
  { id: 'svg:Upstream-3.svg', name: 'Rohan', shape: 'rounded-full bg-[#7cc6fe]' },
  { id: 'svg:Guacamole-1.svg', name: 'Meera', shape: 'rounded-t-[3rem] rounded-b-2xl bg-[#f4a261]' },
  { id: 'svg:Teamwork-2.svg', name: 'Ananya', shape: 'rounded-3xl bg-[#38d399]' },
  { id: 'svg:Cranks-1.svg', name: 'Vikram', shape: 'rounded-full bg-[#ff6b57]' },
];

const VALUE_CARDS = [
  {
    title: 'Dual-Role Profiles.',
    desc: 'Teach skills you have mastered and learn new ones from the exact same account—no separate profiles.',
    bg: 'bg-[#ffe8d6] dark:bg-orange-500/20',
    avatar: 'svg:Afterclap-4.svg',
    linkText: 'Create Profile',
  },
  {
    title: '48-Hour Risk-Free Trial',
    desc: 'Evaluate mentor chemistry and teaching style during an optional 48-hour trial before full commitment.',
    bg: 'bg-[#d9ebf4] dark:bg-sky-500/20',
    avatar: 'svg:OSLO-7.svg',
    linkText: 'How Trials Work',
  },
  {
    title: 'Zero-Fee Direct UPI & Cash',
    desc: 'No payment gateway cuts or middleman commissions. Settle agreed session fees directly via UPI or cash.',
    bg: 'bg-[#e2e3f8] dark:bg-indigo-500/20',
    avatar: 'svg:Juicy.svg',
    linkText: 'Start Exploring',
  },
  {
    title: 'Two-Way Trust & Reviews',
    desc: 'Both mentors and learners rate each other after completed sessions for transparent community reputation.',
    bg: 'bg-[#dcfce7] dark:bg-emerald-500/20',
    avatar: 'svg:Teamwork-5.svg',
    linkText: 'Join Community',
  },
];

const FEATURED_COURSES = [
  {
    title: 'Full-Stack React & Tailwind!',
    subtitle: 'Build modern interfaces 1-on-1 with live code reviews.',
    badge: '48h Trial',
    pillBg: 'bg-[#ffd166] text-slate-950',
    cardBg: 'from-indigo-900 via-slate-900 to-black',
    avatar: 'svg:Afterclap-2.svg',
    mentor: 'Aarav Sharma · ₹400/hr',
  },
  {
    title: 'Be your own UI/UX Designer',
    subtitle: 'Master Figma auto-layout, tokens & interactive prototypes.',
    badge: '48h Trial',
    pillBg: 'bg-[#ff9b7a] text-slate-950',
    cardBg: 'from-amber-900 via-stone-900 to-black',
    avatar: 'svg:OSLO-4.svg',
    mentor: 'Priya Nair · ₹350/session',
  },
  {
    title: 'Speaking out without fear',
    subtitle: 'Confidence, storytelling & technical interview mastery.',
    badge: 'Free Exchange',
    pillBg: 'bg-[#b892ff] text-slate-950',
    cardBg: 'from-purple-900 via-slate-900 to-black',
    avatar: 'svg:Upstream-3.svg',
    mentor: 'Rohan Verma · Peer Swap',
  },
  {
    title: 'Acoustic Guitar Foundations',
    subtitle: 'Play your first 5 songs smoothly in under two weeks.',
    badge: '48h Trial',
    pillBg: 'bg-[#38d399] text-slate-950',
    cardBg: 'from-emerald-900 via-slate-900 to-black',
    avatar: 'svg:Funny Bunny-3.svg',
    mentor: 'Kabir Rao · ₹300/hr',
  },
];

const MENTOR_SHOWCASE = [
  { name: 'Aarav Sharma', city: 'Bengaluru', role: 'Full-Stack & React Mentor', bg: 'bg-[#b892ff]', avatar: 'svg:Afterclap-2.svg' },
  { name: 'Priya Nair', city: 'Mumbai', role: 'Product & UI/UX Designer', bg: 'bg-[#ffd166]', avatar: 'svg:OSLO-4.svg' },
  { name: 'Rohan Verma', city: 'Delhi', role: 'Python & Communication Coach', bg: 'bg-[#38d399]', avatar: 'svg:Upstream-3.svg' },
  { name: 'Meera Kapoor', city: 'Jaipur', role: 'Brand & Visual Illustrator', bg: 'bg-[#ff9b7a]', avatar: 'svg:Guacamole-1.svg' },
];

const COMMUNITY_THREADS = [
  {
    question: 'How does the 48-hour trial work before paying?',
    tag: '@G2G_Guide · Trial Workflow',
    answers: '48h Window',
    avatar: 'svg:Afterclap-6.svg',
  },
  {
    question: 'Can I teach Python on weekends and learn Guitar on weekdays?',
    tag: '@DualRole · Peer Exchange',
    answers: '1 Account',
    avatar: 'svg:Funny Bunny-5.svg',
  },
  {
    question: 'How are direct UPI & cash payments recorded safely?',
    tag: '@ZeroCommission · Payments',
    answers: '0% Fee',
    avatar: 'svg:OSLO-9.svg',
  },
  {
    question: 'What happens after a session is marked Completed?',
    tag: '@Reputation · Two-Way Reviews',
    answers: '1–5 ★ Rating',
    avatar: 'svg:Teamwork-4.svg',
  },
];

const FAQS = [
  {
    q: 'How does Gyaan2Gain differ from traditional course platforms?',
    a: 'Instead of pre-recorded videos or expensive middleman agencies, Gyaan2Gain connects you directly with real peers for 1-on-1 live learning and skill exchange.',
  },
  {
    q: 'Can one account be used to both teach and learn?',
    a: 'Yes! Every registered user has a dual-role profile. You can list up to 5 skills you teach, 5 skills you want to learn, and set your weekly availability hours.',
  },
  {
    q: 'How does the optional 48-hour trial work?',
    a: 'When a listing offers a trial, you can initiate a 48-hour trial booking to evaluate teaching fit. Before the 48 hours expire, you can either continue the arrangement or cancel with zero hassle.',
  },
  {
    q: 'Does Gyaan2Gain charge any commission on payments?',
    a: 'No. Participants settle agreed amounts directly via UPI or Cash, and Gyaan2Gain simply logs expected vs. actual confirmed amounts for transparency.',
  },
];

// Reusable Spinning Geometric Starburst Icon (Connect Reference #3 & #9)
const Starburst = ({ className = 'w-7 h-7 text-[#111318]', points = 12 }) => {
  const coords = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? 48 : 20;
    const angle = (Math.PI * i) / points;
    coords.push(`${50 + r * Math.cos(angle)},${50 + r * Math.sin(angle)}`);
  }
  return (
    <motion.svg
      animate={{ rotate: 360 }}
      transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
      viewBox="0 0 100 100"
      className={`inline-block shrink-0 ${className}`}
    >
      <polygon points={coords.join(' ')} fill="currentColor" />
    </motion.svg>
  );
};

export default function LandingPage({ onGetStarted, onSignIn }) {
  const { isDark } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [joinEmail, setJoinEmail] = useState('');
  const coursesScrollRef = useRef(null);

  const handleLaunch = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const fn = onGetStarted || onSignIn;
    if (fn) fn(e);
  };

  const scrollTo = (id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollCarousel = (dir) => {
    if (!coursesScrollRef.current) return;
    coursesScrollRef.current.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#fdf5ef] dark:bg-[#090a0f] text-[#111318] dark:text-white font-sans selection:bg-[#b892ff] selection:text-slate-950">
      
      {/* ============================================================
          1. HERO SECTION (LangLeap + Connect Architectural Grid & Character Strip)
         ============================================================ */}
      <section
        id="top"
        className="relative pt-4 pb-0 overflow-hidden bg-gradient-to-b from-[#e9f5f8] via-[#fdf3eb] to-[#fae6d8] dark:from-[#0c0e17] dark:via-[#101320] dark:to-[#131625]"
      >
        {/* Subtle Architectural Perspective Grid Overlay (Connect Reference #2) */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.35] dark:opacity-[0.08]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(17,19,24,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,19,24,0.08) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

{/* Top Navbar (LangLeap + Connect Pill CTA) */}
        <header className="relative z-30 max-w-7xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-3 font-extrabold text-2xl sm:text-3xl tracking-tight"
          >
            <img
              src={logoMarkNoText}
              alt="Gyaan2Gain"
              className="h-11 sm:h-12 md:h-14 w-auto object-contain"
            />
            <span className="text-[#111318] dark:text-white">
              Gyaan<span className="text-[#5170FF]">2</span>Gain
            </span>
          </a>

          {/* Center Nav Links (LangLeap style) */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-bold text-[#111318]/80 dark:text-gray-200">
            <button onClick={() => scrollTo('skills-section')} className="hover:text-[#ff5744] transition cursor-pointer">
              Skills
            </button>
            <button onClick={() => scrollTo('features-section')} className="hover:text-[#ff5744] transition cursor-pointer">
              Features
            </button>
            <button onClick={() => scrollTo('mentors-section')} className="hover:text-[#ff5744] transition cursor-pointer">
              Mentors
            </button>
            <button onClick={() => scrollTo('faq-section')} className="hover:text-[#ff5744] transition cursor-pointer">
              FAQ
            </button>
          </nav>

          {/* Right Actions (Theme Toggle + Log In + Purple Pill CTA) */}
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLaunch}
              className="hidden sm:inline-block text-sm font-bold px-4 py-2 text-[#111318] dark:text-white hover:opacity-75 transition cursor-pointer"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={handleLaunch}
              className="px-5 py-2.5 rounded-full bg-[#b892ff] hover:bg-[#a67aff] text-slate-950 font-extrabold text-xs sm:text-sm border border-slate-950/20 shadow-sm transition cursor-pointer"
            >
              Sign up free
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl bg-white/70 dark:bg-white/10"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* Mobile Dropdown Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="md:hidden relative z-30 mx-5 mb-4 p-4 rounded-3xl bg-white dark:bg-[#141720] border border-slate-900/10 shadow-xl flex flex-col gap-3 text-sm font-bold"
            >
              <button onClick={() => scrollTo('skills-section')} className="text-left py-1.5">Skills & Trials</button>
              <button onClick={() => scrollTo('features-section')} className="text-left py-1.5">Features</button>
              <button onClick={() => scrollTo('mentors-section')} className="text-left py-1.5">Peer Mentors</button>
              <button onClick={() => scrollTo('faq-section')} className="text-left py-1.5">FAQ</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Centered Editorial Hero Copy (Connect Reference #2) */}
        <div className="relative z-20 max-w-4xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-12 text-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="font-serif text-4xl sm:text-6xl lg:text-[4.35rem] font-bold tracking-tight leading-[1.08] text-[#111318] dark:text-white">
              An Easier, More Powerful <br className="hidden sm:block" />
              Platform To Grow{' '}
              <span className="relative inline-block">
                Skills
                {/* Hand-drawn Orange Underline SVG (Connect Reference #2) */}
                <motion.svg
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.9, delay: 0.35 }}
                  viewBox="0 0 220 18"
                  fill="none"
                  className="w-full h-3.5 -mt-1 text-[#ff7b39]"
                >
                  <motion.path
                    d="M4 13C58 4 156 3 216 12"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </motion.svg>
              </span>
            </h1>

            <p className="mt-6 text-base sm:text-lg text-slate-700 dark:text-gray-300 max-w-xl mx-auto leading-relaxed font-medium">
              Build your network, teach what you know, and learn what you don’t—with optional 48-hour trials and zero-fee direct UPI or cash exchange.
            </p>

            {/* Mint Pill CTA + Watch/Explore Link (Connect Reference #2 + LangLeap #1) */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={handleLaunch}
                className="px-8 py-4 rounded-full bg-[#38d399] hover:bg-[#2bc48a] text-slate-950 font-extrabold text-sm sm:text-base border border-slate-950/20 shadow-lg shadow-emerald-500/20 flex items-center gap-2 cursor-pointer"
              >
                <span>Get Started Free</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>

              <button
                type="button"
                onClick={() => scrollTo('how-it-works')}
                className="px-6 py-4 rounded-full bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 text-[#111318] dark:text-white font-bold text-sm flex items-center gap-2.5 border border-slate-950/10 dark:border-white/10 transition cursor-pointer"
              >
                <span className="w-7 h-7 rounded-full border border-slate-950/30 dark:border-white/30 flex items-center justify-center">
                  <Play className="w-3 h-3 fill-current ml-0.5" />
                </span>
                <span>See how it works</span>
              </button>
            </div>
          </motion.div>
        </div>

        {/* Bottom Character Avatar Strip (Connect Reference #2 Colorful Geometric Shapes) */}
        <div className="relative z-20 max-w-7xl mx-auto px-4 pt-4">
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-3 sm:gap-5 items-end">
            {HERO_CHARACTERS.map((char, idx) => {
              const src = resolveAvatarSrc(char.id);
              return (
                <motion.div
                  key={char.id}
                  initial={{ opacity: 0, y: 28 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.07, duration: 0.5 }}
                  whileHover={{ y: -8 }}
                  onClick={handleLaunch}
                  className={`${
                    idx >= 5 ? 'hidden lg:flex' : idx >= 3 ? 'hidden sm:flex' : 'flex'
                  } ${char.shape} h-36 sm:h-44 pt-4 px-2 flex-col items-center justify-end overflow-hidden border border-slate-950/15 shadow-md cursor-pointer`}
                >
                  {src && (
                    <img
                      src={src}
                      alt={char.name}
                      className="w-28 h-28 sm:w-36 sm:h-36 object-contain translate-y-1"
                    />
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================
          2. LANG-LEAP 4 VALUE CARDS SECTION (Reference #1)
         ============================================================ */}
      <section className="relative z-20 max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {VALUE_CARDS.map((card, i) => {
            const avatarSrc = resolveAvatarSrc(card.avatar);
            return (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                whileHover={{ y: -5 }}
                onClick={handleLaunch}
                className="rounded-[2rem] bg-white dark:bg-[#141720] border border-slate-900/10 dark:border-white/10 p-6 flex flex-col justify-between shadow-sm cursor-pointer"
              >
                <div>
                  <div className={`w-16 h-16 rounded-2xl ${card.bg} p-2 mb-5 flex items-center justify-center`}>
                    {avatarSrc && <img src={avatarSrc} alt={card.title} className="w-full h-full object-contain" />}
                  </div>
                  <h3 className="text-xl font-extrabold text-[#111318] dark:text-white leading-snug mb-2.5">
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-gray-400 leading-relaxed">
                    {card.desc}
                  </p>
                </div>

                <div className="pt-5 mt-4 flex items-center gap-1.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                  <span>{card.linkText}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ============================================================
          3. CORAL CURVED MANIFESTO BANNER WITH SPINNING STARBURSTS (Connect Reference #3)
         ============================================================ */}
      <section
        id="how-it-works"
        className="relative bg-[#ff5b49] text-[#111318] py-20 sm:py-28 px-5 sm:px-8 my-6"
        style={{
          borderRadius: '3.5rem',
        }}
      >
        <div className="max-w-4xl mx-auto relative">
          <p className="font-serif text-2xl sm:text-4xl lg:text-[2.85rem] font-medium leading-[1.28] tracking-tight">
            Within any{' '}
            <Starburst className="w-7 h-7 sm:w-9 sm:h-9 mx-1 text-[#111318]" points={12} />{' '}
            skill field, learning directly from a peer accelerates how fast you grow{' '}
            <Starburst className="w-7 h-7 sm:w-9 sm:h-9 mx-1 text-[#111318]" points={10} />{' '}
            beyond pre-recorded videos. Experience the power{' '}
            <span className="inline-flex items-center gap-2 px-5 py-1 rounded-full border-2 border-[#111318] font-bold">
              of 1-on-1 exchange
              <Starburst className="w-6 h-6 text-[#111318]" points={12} />
            </span>
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-6">
            <div className="flex flex-wrap gap-3 text-xs sm:text-sm font-extrabold">
              <span className="px-4 py-2 rounded-full bg-white/90 text-[#111318]">
                1. Pick Character & Skills
              </span>
              <span className="px-4 py-2 rounded-full bg-white/90 text-[#111318]">
                2. Start 48h Risk-Free Trial
              </span>
              <span className="px-4 py-2 rounded-full bg-white/90 text-[#111318]">
                3. Settle via UPI / Cash & Review
              </span>
            </div>

            <button
              type="button"
              onClick={handleLaunch}
              aria-label="Start Now"
              className="w-16 h-16 rounded-full border-2 border-[#111318] hover:bg-[#111318] hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
            >
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
        </div>
      </section>

      {/* ============================================================
          4. SKILL TRACKS CAROUSEL WITH ARROW CONTROLS (Connect Reference #4)
         ============================================================ */}
      <section id="skills-section" className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
          <h2 className="font-serif text-3xl sm:text-5xl font-bold text-[#111318] dark:text-white leading-[1.12] max-w-lg">
            Get enrolled in the skills <br />
            taught by peer mentors!
          </h2>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => scrollCarousel(-1)}
              aria-label="Scroll left"
              className="w-12 h-12 rounded-full border border-slate-950/25 dark:border-white/20 hover:bg-[#111318] hover:text-white dark:hover:bg-white dark:hover:text-slate-950 flex items-center justify-center transition cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel(1)}
              aria-label="Scroll right"
              className="w-12 h-12 rounded-full border border-slate-950/25 dark:border-white/20 hover:bg-[#111318] hover:text-white dark:hover:bg-white dark:hover:text-slate-950 flex items-center justify-center transition cursor-pointer"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div
          ref={coursesScrollRef}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 overflow-x-auto pb-2"
        >
          {FEATURED_COURSES.map((course) => {
            const avatarSrc = resolveAvatarSrc(course.avatar);
            return (
              <motion.div
                key={course.title}
                whileHover={{ y: -6 }}
                onClick={handleLaunch}
                className={`rounded-[2rem] bg-gradient-to-b ${course.cardBg} text-white p-6 min-h-[340px] flex flex-col justify-between relative overflow-hidden shadow-lg cursor-pointer group`}
              >
                {/* Top Character Illustration */}
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white/15 backdrop-blur-md">
                    {course.badge}
                  </span>
                  <span className="text-xs font-semibold text-white/75">{course.mentor}</span>
                </div>

                <div className="my-4 w-28 h-28 mx-auto rounded-3xl bg-white/10 p-2 flex items-center justify-center group-hover:scale-105 transition-transform">
                  {avatarSrc && <img src={avatarSrc} alt={course.title} className="w-full h-full object-contain" />}
                </div>

                <div>
                  <h3 className="font-serif text-xl font-bold leading-snug mb-1.5">
                    {course.title}
                  </h3>
                  <p className="text-xs text-white/75 mb-4 line-clamp-2">
                    {course.subtitle}
                  </p>
                  <span className={`inline-block px-4 py-1.5 rounded-full text-xs font-extrabold ${course.pillBg}`}>
                    Request Session
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ============================================================
          5. ALTERNATING FEATURE CUTOUT ROWS (Connect Reference #5)
         ============================================================ */}
      <section id="features-section" className="max-w-7xl mx-auto px-5 sm:px-8 py-12 space-y-16">
        {/* Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-4 max-w-lg">
            <span className="inline-block px-4 py-1.5 rounded-full bg-[#b892ff] text-slate-950 text-xs font-extrabold border border-slate-950/15">
              Our Features
            </span>
            <h2 className="font-serif text-3xl sm:text-5xl font-bold text-[#111318] dark:text-white leading-[1.12]">
              Make the most of your time for your enhancement
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-gray-300 leading-relaxed">
              Every user on Gyaan2Gain can publish teachable skills, set weekly availability windows, and test compatibility with an optional 48-hour trial before committing.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleLaunch}
                className="px-6 py-3 rounded-full bg-[#111318] dark:bg-indigo-600 text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Build Your Dual-Role Profile</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="rounded-[2.5rem] bg-[#f4f4f1] dark:bg-[#141720] p-8 sm:p-12 flex items-center justify-center border border-slate-900/5 dark:border-white/10">
            <motion.div
              whileHover={{ rotate: 3, scale: 1.03 }}
              className="w-60 h-60 sm:w-72 sm:h-72 rounded-full bg-[#ff9b54] border-2 border-[#111318] flex items-center justify-center p-6 shadow-xl overflow-hidden"
            >
              <img
                src={resolveAvatarSrc('svg:Afterclap-8.svg')}
                alt="Skill Enhancement"
                className="w-full h-full object-contain"
              />
            </motion.div>
          </div>
        </div>

        {/* Row 2 (Reversed) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="order-2 lg:order-1 rounded-[2.5rem] bg-[#f4f4f1] dark:bg-[#141720] p-8 sm:p-12 flex items-center justify-center border border-slate-900/5 dark:border-white/10">
            <motion.div
              whileHover={{ rotate: -3, scale: 1.03 }}
              className="w-60 h-60 sm:w-72 sm:h-72 rounded-[3rem] bg-[#38d399] border-2 border-[#111318] flex items-center justify-center p-6 shadow-xl overflow-hidden"
            >
              <img
                src={resolveAvatarSrc('svg:OSLO-11.svg')}
                alt="Join Anywhere"
                className="w-full h-full object-contain"
              />
            </motion.div>
          </div>

          <div className="order-1 lg:order-2 space-y-4 max-w-lg lg:ml-auto">
            <span className="inline-block px-4 py-1.5 rounded-full bg-[#ff9b54] text-slate-950 text-xs font-extrabold border border-slate-950/15">
              Zero Commission
            </span>
            <h2 className="font-serif text-3xl sm:text-5xl font-bold text-[#111318] dark:text-white leading-[1.12]">
              You can join anytime from anywhere
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-gray-300 leading-relaxed">
              Coordinate online or local sessions on your schedule, settle fees directly through UPI or cash with zero platform deductions, and build verified two-way ratings.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleLaunch}
                className="px-6 py-3 rounded-full bg-[#38d399] text-slate-950 text-xs font-extrabold border border-slate-950/15 inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Explore Live Mentors</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          6. COLOR-BLOCKED MENTOR PORTRAIT CARDS (Connect Reference #6)
         ============================================================ */}
      <section id="mentors-section" className="bg-[#fae6d8] dark:bg-[#11131c] py-16 px-5 sm:px-8 mt-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-serif text-3xl sm:text-5xl font-bold text-[#111318] dark:text-white">
                Meet our peer mentors
              </h2>
              <p className="text-sm text-slate-600 dark:text-gray-400 mt-1">
                95+ expressive character avatars to represent your dual-role identity.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLaunch}
              className="px-5 py-2.5 rounded-full bg-[#111318] dark:bg-white text-white dark:text-slate-950 text-xs font-extrabold w-fit cursor-pointer"
            >
              View All Mentors →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {MENTOR_SHOWCASE.map((m) => {
              const avatarSrc = resolveAvatarSrc(m.avatar);
              return (
                <motion.div
                  key={m.name}
                  whileHover={{ y: -6 }}
                  onClick={handleLaunch}
                  className="cursor-pointer group"
                >
                  <div
                    className={`${m.bg} h-64 rounded-t-3xl rounded-b-xl border border-slate-950/15 p-4 flex items-end justify-center overflow-hidden shadow-sm`}
                  >
                    {avatarSrc && (
                      <img
                        src={avatarSrc}
                        alt={m.name}
                        className="w-48 h-48 object-contain group-hover:scale-105 transition-transform"
                      />
                    )}
                  </div>
                  <div className="pt-3.5 space-y-1">
                    <span className="inline-block px-3 py-0.5 rounded-full border border-slate-950/25 dark:border-white/25 text-[11px] font-bold">
                      {m.city}
                    </span>
                    <h3 className="text-lg font-extrabold text-[#111318] dark:text-white pt-0.5">
                      {m.name}
                    </h3>
                    <p className="text-xs font-medium text-slate-600 dark:text-gray-400">
                      {m.role}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================
          7. MINT COMMUNITY SHOWCASE SECTION (Connect Reference #7)
         ============================================================ */}
      <section
        className="bg-[#38d399] text-[#111318] py-20 px-5 sm:px-8"
        style={{ borderBottomLeftRadius: '3.5rem', borderBottomRightRadius: '3.5rem' }}
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <h2 className="font-serif text-4xl sm:text-5xl font-bold leading-[1.08]">
              The community <br />
              welcomes you!
            </h2>
            <p className="text-sm sm:text-base text-slate-900/85 leading-relaxed max-w-md font-medium">
              Be a member of a collaborative marketplace to learn, teach, and grow. Together we achieve far more than learning alone.
            </p>
            <button
              type="button"
              onClick={handleLaunch}
              className="px-7 py-3.5 rounded-full bg-white hover:bg-slate-50 text-slate-950 font-extrabold text-xs sm:text-sm border border-slate-950/20 shadow-md cursor-pointer"
            >
              Join the Community
            </button>
          </div>

          <div className="lg:col-span-7 space-y-3.5">
            {COMMUNITY_THREADS.map((item) => {
              const src = resolveAvatarSrc(item.avatar);
              return (
                <motion.div
                  key={item.question}
                  whileHover={{ x: 6 }}
                  onClick={handleLaunch}
                  className="rounded-2xl bg-white border border-slate-950/15 p-4 flex items-center justify-between gap-4 shadow-sm cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-full bg-[#ffd166] border border-slate-950/15 p-1 shrink-0 overflow-hidden">
                      {src && <img src={src} alt="" className="w-full h-full object-contain" />}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-extrabold text-slate-950 truncate">
                        {item.question}
                      </h4>
                      <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                        {item.tag}
                      </p>
                    </div>
                  </div>
                  <span className="px-3.5 py-1.5 rounded-full border border-slate-950/20 text-xs font-extrabold whitespace-nowrap shrink-0">
                    {item.answers}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================
          8. DUAL-ROW INFINITE MARQUEE RIBBON (Connect Reference #9)
         ============================================================ */}
      <section className="py-14 overflow-hidden bg-white dark:bg-[#090a0f]">
        <div className="border-y border-slate-950/15 dark:border-white/10 py-4 overflow-hidden">
          <motion.div
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
            className="flex items-center gap-8 whitespace-nowrap w-max font-serif text-3xl sm:text-5xl font-medium"
          >
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-8">
                <span>Grow Your</span>
                <Starburst className="w-8 h-8 text-[#38d399]" points={12} />
                <span>Personal Skill &amp; Share With All</span>
                <Starburst className="w-8 h-8 text-[#ff5b49]" points={12} />
              </div>
            ))}
          </motion.div>
        </div>

        <div className="border-b border-slate-950/15 dark:border-white/10 py-4 overflow-hidden">
          <motion.div
            animate={{ x: ['-50%', '0%'] }}
            transition={{ duration: 26, repeat: Infinity, ease: 'linear' }}
            className="flex items-center gap-8 whitespace-nowrap w-max font-serif text-3xl sm:text-5xl font-medium"
          >
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-8">
                <span>An Easier, More Powerful Platform</span>
                <Starburst className="w-8 h-8 text-[#ff5b49]" points={12} />
                <span>To Exchange Skills &amp; 48h Trials</span>
                <Starburst className="w-8 h-8 text-[#b892ff]" points={12} />
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          9. FREQUENTLY ASKED QUESTIONS ACCORDION (Connect Reference #9 & #10)
         ============================================================ */}
      <section
        id="faq-section"
        className="bg-[#fae6d8] dark:bg-[#11131c] pt-20 pb-24 px-5 sm:px-8"
        style={{ borderTopLeftRadius: '3.5rem', borderTopRightRadius: '3.5rem' }}
      >
        <div className="max-w-3xl mx-auto">
          <h2 className="font-serif text-3xl sm:text-5xl font-bold text-center text-[#111318] dark:text-white mb-10">
            Frequently <br />
            Asked Questions
          </h2>

          <div className="space-y-3.5">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-3xl bg-white dark:bg-[#161925] border border-slate-950/15 dark:border-white/10 overflow-hidden shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-extrabold text-[#111318] dark:text-white">
                      {item.q}
                    </span>
                    <span className="w-8 h-8 rounded-full border border-slate-950/20 dark:border-white/20 flex items-center justify-center shrink-0">
                      {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    </span>
                  </button>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="px-6 pb-5 text-xs sm:text-sm text-slate-600 dark:text-gray-300 leading-relaxed"
                      >
                        {item.a}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================
          10. MINT CURVED FOOTER CTA BANNER (Connect Reference #10)
         ============================================================ */}
      <footer
        className="bg-[#38d399] text-[#111318] py-20 px-5 sm:px-8 -mt-8 relative z-10"
        style={{ borderTopLeftRadius: '3.5rem', borderTopRightRadius: '3.5rem' }}
      >
        <div className="max-w-2xl mx-auto text-center space-y-5">
          <h2 className="font-serif text-3xl sm:text-5xl font-bold leading-[1.1]">
            Join with us &amp; <br />
            grow your Personal Skills
          </h2>
          <p className="text-xs sm:text-sm text-slate-900/80 max-w-md mx-auto font-medium">
            Create your dual-role profile in under 60 seconds, pick your character avatar, and start learning or mentoring today.
          </p>

          <form
            onSubmit={handleLaunch}
            className="max-w-md mx-auto bg-white rounded-full p-1.5 pl-5 border border-slate-950/20 flex items-center gap-2 shadow-lg"
          >
            <input
              type="email"
              value={joinEmail}
              onChange={(e) => setJoinEmail(e.target.value)}
              placeholder="Enter Your Email"
              className="flex-1 bg-transparent text-sm font-medium text-slate-950 placeholder-slate-400 outline-none min-w-0"
            />
            <button
              type="submit"
              className="px-6 py-3 rounded-full bg-[#b892ff] hover:bg-[#a67aff] text-slate-950 font-extrabold text-xs sm:text-sm border border-slate-950/15 transition cursor-pointer shrink-0"
            >
              Get Started
            </button>
          </form>

          <div className="pt-8 text-xs font-bold text-slate-950/70 flex flex-wrap items-center justify-center gap-6">
            <span>© 2024–2026 Gyaan2Gain</span>
            <button type="button" onClick={() => scrollTo('top')} className="hover:underline cursor-pointer">
              Back to Top ↑
            </button>
            <button type="button" onClick={handleLaunch} className="hover:underline cursor-pointer">
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}