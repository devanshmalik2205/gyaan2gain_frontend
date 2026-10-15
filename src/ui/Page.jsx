import Backdrop from './Backdrop.jsx';
import RibbonGlow from '../originkit/RibbonGlow.jsx';

/** Dark page shell. backdrop="beam" (default) = cursor-reactive waterfall; backdrop="ribbon" = Originkit RibbonGlow. */
export default function Page({ children, surfaceRef, beamPosition, intensity, spill, backdrop = 'beam', className = '' }) {
  return (
    <div className={`relative isolate min-h-screen bg-[#05060b] text-white font-sans overflow-hidden ${className}`}>
      {backdrop === 'ribbon' ? (
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-[0.62]" aria-hidden="true">
          <RibbonGlow background="#05060b" color1="#5b5bff" color2="#8b5cf6" speed={30} hover={60} />
        </div>
      ) : (
        <Backdrop surfaceRef={surfaceRef} beamPosition={beamPosition} intensity={intensity} spill={spill} />
      )}
      {children}
    </div>
  );
}
