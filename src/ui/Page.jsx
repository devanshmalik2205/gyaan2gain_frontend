import Backdrop from './Backdrop.jsx';
import RibbonGlow from '../originkit/RibbonGlow.jsx';
import { useTheme } from './theme.jsx';

/** Page shell for both themes. backdrop="beam" (default) = cursor-reactive waterfall; backdrop="ribbon" = Originkit RibbonGlow. */
export default function Page({ children, surfaceRef, beamPosition, intensity, spill, backdrop = 'beam', className = '' }) {
  const { isDark } = useTheme();
  return (
    <div className={`relative isolate min-h-screen bg-[#eaecff] text-slate-900 dark:bg-[#05060b] dark:text-white font-sans overflow-hidden ${className}`}>
      {/* light mode only: soft colour pools so the page isn't flat */}
      {!isDark && (
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true"
          style={{ background: 'radial-gradient(60% 50% at 15% 10%, rgba(99,102,241,.32), transparent 70%), radial-gradient(55% 45% at 90% 35%, rgba(139,92,246,.30), transparent 70%), radial-gradient(60% 50% at 40% 100%, rgba(56,189,248,.26), transparent 70%)' }} />
      )}
      {backdrop === 'ribbon' ? (
        <div className={`pointer-events-none absolute inset-0 -z-10 ${isDark ? 'opacity-[0.62]' : 'opacity-90'}`} aria-hidden="true">
          {isDark
            ? <RibbonGlow background="#05060b" color1="#5b5bff" color2="#8b5cf6" speed={30} hover={60} />
            : <RibbonGlow background="#eaecff" color1="#3b2fd6" color2="#7c3aed" speed={30} hover={60} />}
        </div>
      ) : (
        <Backdrop surfaceRef={surfaceRef} beamPosition={beamPosition} intensity={intensity} spill={spill} />
      )}
      {children}
    </div>
  );
}
