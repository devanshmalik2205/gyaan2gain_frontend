import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';

// Adapted from SmoothUI "animated-tabs" (https://smoothui.dev, MIT): pill variant, light + dark colours, plain JSX.
const SPRING = { type: 'spring', bounce: 0.05, duration: 0.3 };

export default function AnimatedTabs({ tabs, activeTab, onChange, className = '' }) {
  const reduce = useReducedMotion();
  const layoutId = `tabs-${useId()}`;
  const move = (i, d) => { const n = tabs[(i + d + tabs.length) % tabs.length]; onChange(n.id); document.getElementById(`${layoutId}-${n.id}`)?.focus(); };
  return (
    <div role="tablist" aria-label="Sections" className={`relative inline-flex gap-1 rounded-full bg-white/75 border border-indigo-900/10 shadow-sm dark:shadow-none dark:bg-white/[0.06] dark:border-white/10 p-1 backdrop-blur ${className}`}>
      {tabs.map((tab, i) => {
        const on = activeTab === tab.id;
        return (
          <button key={tab.id} id={`${layoutId}-${tab.id}`} role="tab" aria-selected={on} tabIndex={on ? 0 : -1} type="button"
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); move(i, 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); move(i, -1); } }}
            className={`relative z-10 flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-indigo-500 dark:focus-visible:outline-indigo-400 ${on ? 'text-indigo-700 dark:text-white' : 'text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white'}`}>
            {on && <motion.span layoutId={layoutId} transition={reduce ? { duration: 0 } : SPRING}
              className="absolute inset-0 -z-10 rounded-full bg-indigo-500/15 border border-indigo-500/30 shadow-[0_0_20px_rgba(99,102,241,.2)] dark:bg-indigo-500/25 dark:border-indigo-300/30 dark:shadow-[0_0_24px_rgba(99,102,241,.35)]" />}
            {tab.icon}{tab.label}
          </button>
        );
      })}
    </div>
  );
}
