import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import LaserFlow from '../reactbits/LaserFlow.jsx';
import { useTheme } from './theme.jsx';

// LaserFlow (ReactBits) needs WebGL2. Browsers/preview panes without it get the CSS + Motion fallback below.
let webgl2Cache;
function hasWebGL2() {
  if (webgl2Cache !== undefined) return webgl2Cache;
  try {
    const c = document.createElement('canvas');
    webgl2Cache = !!c.getContext('webgl2');
  } catch { webgl2Cache = false; }
  return webgl2Cache;
}

/** Fallback waterfall built from CSS gradients and Motion springs. Also follows the cursor. */
function FallbackBeam({ surfaceRef, beamPosition, isDark }) {
  const host = useRef(null);
  const [geo, setGeo] = useState({ x: 600, y: 360, w: 700 });
  const mx = useMotionValue(0.5), my = useMotionValue(0.4);
  const sx = useSpring(mx, { stiffness: 70, damping: 18 });
  const sy = useSpring(my, { stiffness: 70, damping: 18 });
  const lightX = useTransform(sx, v => `${v * 100}%`);
  const lightY = useTransform(sy, v => `${v * 100}%`);
  const tilt = useTransform(sx, v => (v - beamPosition) * 14);   // degrees, beam leans toward the cursor
  const fogX = useTransform(sx, v => (v - 0.5) * -60);
  const fogY = useTransform(sy, v => (v - 0.5) * -40);

  useEffect(() => {
    const measure = () => {
      const h = host.current; if (!h) return;
      const hr = h.getBoundingClientRect();
      const r = surfaceRef?.current?.getBoundingClientRect();
      setGeo({ x: hr.width * beamPosition, y: r ? Math.max(120, r.top - hr.top) : hr.height * 0.45, w: hr.width });
    };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(host.current);
    window.addEventListener('scroll', measure, { passive: true });
    const move = (e) => { const r = host.current.getBoundingClientRect(); mx.set((e.clientX - r.left) / r.width); my.set((e.clientY - r.top) / r.height); };
    window.addEventListener('pointermove', move, { passive: true });
    const t = setInterval(measure, 800);
    return () => { ro.disconnect(); window.removeEventListener('scroll', measure); window.removeEventListener('pointermove', move); clearInterval(t); };
  }, [surfaceRef, beamPosition, mx, my]);

  return (
    <div ref={host} className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <motion.div className="absolute -inset-[20%]" style={{ x: fogX, y: fogY,
        background: isDark
          ? `radial-gradient(40% 35% at ${beamPosition * 100}% 30%, rgba(70,90,255,.38), transparent 70%), radial-gradient(35% 30% at 25% 70%, rgba(80,60,220,.2), transparent 70%), radial-gradient(30% 30% at 85% 60%, rgba(40,110,255,.22), transparent 70%)`
          : `radial-gradient(40% 35% at ${beamPosition * 100}% 30%, rgba(79,70,229,.45), transparent 70%), radial-gradient(35% 30% at 25% 70%, rgba(139,92,246,.3), transparent 70%), radial-gradient(30% 30% at 85% 60%, rgba(56,140,255,.3), transparent 70%)` }} />
      <motion.div className="absolute top-0 origin-top" style={{ left: geo.x - 160, width: 320, height: geo.y, rotate: tilt }}>
        <div className="absolute inset-0 blur-2xl opacity-80" style={{ clipPath: 'polygon(49.5% 0,50.5% 0,100% 100%,0 100%)', background: isDark ? 'linear-gradient(#fff0, rgba(150,170,255,.9))' : 'linear-gradient(#fff0, rgba(79,70,229,.7))' }} />
        <div className="absolute inset-0 blur-md" style={{ clipPath: 'polygon(49.8% 0,50.2% 0,78% 100%,22% 100%)', background: isDark ? 'linear-gradient(#fff0, #fff)' : 'linear-gradient(#fff0, rgba(67,56,202,.9))' }} />
        <div style={{ background: isDark ? "#fff" : "#4338ca", "--core-glow": isDark ? "#fff" : "rgba(67,56,202,.7)" }} className="absolute left-1/2 top-0 bottom-0 w-[2px] -ml-px shadow-[0_0_14px_var(--core-glow)]" />
      </motion.div>
      <div className="absolute rounded-[50%] blur-2xl" style={{ left: geo.x - 360, top: geo.y - 60, width: 720, height: 130, background: isDark ? 'radial-gradient(closest-side, rgba(255,255,255,.9), rgba(120,140,255,.45) 45%, transparent)' : 'radial-gradient(closest-side, rgba(129,140,248,.85), rgba(99,102,241,.4) 45%, transparent)' }} />
      <motion.div className="absolute w-[520px] h-[520px] -ml-[260px] -mt-[260px] rounded-full" style={{ left: lightX, top: lightY, background: isDark ? 'radial-gradient(closest-side, rgba(110,120,255,.28), transparent)' : 'radial-gradient(closest-side, rgba(99,102,241,.22), transparent)' }} />
    </div>
  );
}

/**
 * Waterfall backdrop (dark and light). Put it as the first child of a `relative` wrapper.
 * `surfaceRef` is the element the beam lands on.
 */
export default function Backdrop({ surfaceRef, beamPosition = 0.62, intensity = 1.6, spill = 1, className = '' }) {
  const [gl2] = useState(hasWebGL2);
  const { isDark } = useTheme();
  return (
    <div className={`pointer-events-none absolute inset-0 -z-10 ${className}`} aria-hidden="true">
      {gl2 ? (
        <LaserFlow surfaceRef={surfaceRef} beamPosition={beamPosition} color={isDark ? '#5b5bff' : '#3730a3'} intensity={isDark ? intensity : intensity * 1.9}
          fog={isDark ? 0.35 : 0.55} dust={1.2} flare={1.4} spread={isDark ? 1.4 : 1.8} spill={isDark ? spill : Math.max(spill, 0.6)} theme={isDark ? 'dark' : 'light'} intro={false} />
      ) : (
        <FallbackBeam surfaceRef={surfaceRef} beamPosition={beamPosition} isDark={isDark} />
      )}
    </div>
  );
}
