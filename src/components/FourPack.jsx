import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { FLAVOURS } from '../config/theme';
import { useFlavour } from '../context/FlavourContext';
import { SunburstBackground } from './ui/SunburstBackground';

const FourPackCans = lazy(() => import('./FourPackCans'));

/**
 * Equal-sized interactive 4-can fallback used while lazy WebGL hydrates
 * or when WebGL is unavailable — keeps all 4 cans identical in size & baseline.
 */
function FourPackFallback({ orderedIds, onSelect }) {
  return (
    <div className="w-full h-full flex items-end justify-center gap-[1.2%] px-[6.5%] pb-[2%]">
      {orderedIds.map((id) => {
        const flavour = FLAVOURS.find((f) => f.id === id) || FLAVOURS[0];
        return (
          <motion.button
            key={flavour.id}
            layout
            type="button"
            onClick={() => onSelect(flavour.id)}
            aria-label={`Move ${flavour.name} to the front`}
            whileHover={{ y: -14 }}
            transition={{ duration: 0.5, ease: [0.42, 0, 0.58, 1] }}
            className="relative flex-1 h-[78%] rounded-xl sm:rounded-2xl border-[2.5px] border-[#14101C] flex flex-col items-center justify-between py-3 px-1.5 cursor-pointer overflow-hidden"
            style={{ backgroundColor: flavour.can.body }}
          >
            <span className="w-full h-2 rounded-full bg-[#e6ecf2]/90 border border-[#14101C]/40" />
            <span className="font-display font-black text-xs sm:text-base text-[#FFF6E0] tracking-tight -rotate-90 whitespace-nowrap">
              SQUEEZI
            </span>
            <span className="font-mono text-[8px] sm:text-[10px] font-bold uppercase text-[#FFF6E0] bg-[#14101C]/40 rounded-full px-1.5 py-0.5 truncate max-w-full">
              {flavour.name}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

/**
 * Section: THE RANGE (pink #FF6FA8 sunburst)
 * Pure brand showcase: four identically sized 330 ml slim cans standing side-by-side
 * inside a cream cardboard tray hiding the bottom ~25% of every can.
 * Picking a chip or clicking any can slides that flavour to slot 1 (leftmost) with a
 * 0.15 can-height hop while preserving the relative lineup of the other three.
 */
export default function FourPack({ hasWebGL }) {
  const { reducedMotion } = useFlavour();
  const sectionRef = useRef(null);
  const [nearView, setNearView] = useState(false);
  const [inView, setInView] = useState(false);

  // Lineup of flavour IDs; index 0 is always slot 1 (leftmost / leading)
  const [orderedIds, setOrderedIds] = useState(() => FLAVOURS.map((f) => f.id));

  const leadFlavourId = orderedIds[0];
  const leadFlavour =
    FLAVOURS.find((f) => f.id === leadFlavourId) || FLAVOURS[0];

  const handleSelectLead = useCallback((flavourId) => {
    setOrderedIds((prev) => {
      if (prev[0] === flavourId) return prev;
      return [flavourId, ...prev.filter((id) => id !== flavourId)];
    });
  }, []);

  // Lazy-mount the WebGL tray ahead of viewport and trigger staggered drop-in on entry
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const nearObs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNearView(true);
      },
      { rootMargin: '320px 0px' }
    );
    const inObs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setInView(true);
      },
      { threshold: 0.16 }
    );

    nearObs.observe(el);
    inObs.observe(el);
    return () => {
      nearObs.disconnect();
      inObs.disconnect();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="range"
      className="relative min-h-[95svh] w-full bg-[#FF6FA8] text-[#14101C] py-20 sm:py-28 lg:py-32 px-4 sm:px-8 lg:px-10 overflow-x-clip flex items-center"
    >
      {/* Pink Sunburst Background */}
      <SunburstBackground
        rayColor="rgba(255, 170, 204, 0.42)"
        centerX="70%"
        centerY="48%"
        className="z-0"
      />

      <div className="relative z-30 mx-auto w-full max-w-[1360px] grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-10">
        {/* Left Controls & Copy */}
        <div className="lg:col-span-5 flex flex-col gap-5 sm:gap-6">
          <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] text-[#14101C]/75">
            04 / THE RANGE
          </span>

          <h2 className="font-display font-black text-4xl sm:text-5xl lg:text-[3.4rem] leading-[1.02] tracking-[-0.035em] text-[#14101C]">
            Four loud
            <br />
            ones, one
            <br />
            cold box.
          </h2>

          <p className="max-w-md text-sm sm:text-base lg:text-[17px] font-medium leading-relaxed text-[#14101C]/88">
            One of each SQUEEZI flavour, pressed cold and lined up ready. Pick a
            flavour to bring it to the front.
          </p>

          {/* Clickable Flavour Chips */}
          <div className="flex flex-col gap-2.5 pt-1">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#14101C]/78">
              PICK A FLAVOUR
            </span>
            <div
              role="radiogroup"
              aria-label="Pick a flavour to bring to the front"
              className="flex flex-wrap gap-2 sm:gap-2.5"
            >
              {FLAVOURS.map((flavour) => {
                const isSelected = flavour.id === leadFlavourId;
                return (
                  <button
                    key={flavour.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectLead(flavour.id)}
                    className={`brutal-btn-sm rounded-full h-[40px] px-3.5 flex items-center gap-2 font-sans font-bold text-xs sm:text-[13.5px] whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#14101C] text-[#FFF6E0]'
                        : 'bg-[#FFF6E0] text-[#14101C]'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border-[1.8px] border-[#14101C] shrink-0"
                      style={{ backgroundColor: flavour.dotColor }}
                    />
                    <span>{flavour.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.15em] text-[#14101C]/78">
            TIP / CLICK ANY CAN TO PUT THAT FLAVOUR FIRST
          </p>
        </div>

        {/* Right Interactive 4-Can Cardboard Tray */}
        <div className="lg:col-span-7 relative flex flex-col items-center justify-end">
          <div className="relative w-full max-w-[680px]">
            {/* Aspect-locked orthographic stage: 536w x 365h guarantees identical ~6.4% side margins
                and exact ~24% bottom overlap across 1440px, 768px, and 390px! */}
            <div data-fourpack-stage className="relative w-full aspect-[536/365]">
              {/* Inner cardboard tray back wall rising cleanly behind the lower ~36% of the cans */}
              <div
                aria-hidden="true"
                className="absolute bottom-[6%] left-[1.5%] right-[1.5%] h-[32%] bg-[#E7DAC0] border-[2.5px] border-[#14101C] rounded-t-md z-0"
              />

              {/* 4 Identically Sized 3D Slim Cans (OrthographicCamera) */}
              <div className="absolute inset-0 z-10">
                {hasWebGL && nearView ? (
                  <Suspense
                    fallback={
                      <FourPackFallback
                        orderedIds={orderedIds}
                        onSelect={handleSelectLead}
                      />
                    }
                  >
                    <FourPackCans
                      orderedIds={orderedIds}
                      onSelectFlavour={handleSelectLead}
                      inView={inView}
                      reducedMotion={reducedMotion}
                    />
                  </Suspense>
                ) : (
                  <FourPackFallback
                    orderedIds={orderedIds}
                    onSelect={handleSelectLead}
                  />
                )}
              </div>
            </div>

            {/* Wide Cream Front Cardboard Tray Panel overlapping & hiding the bottom ~24–25% of every can */}
            <div
              data-fourpack-tray
              className="relative z-20 -mt-[13.6%] w-full bg-[#FFF6E0] border-[3px] border-[#14101C] shadow-[6px_6px_0px_#14101C] rounded-sm overflow-hidden grid grid-cols-12 items-stretch min-h-[74px] sm:min-h-[108px]"
            >
              {/* Left: Big SQUEEZI wordmark + mono LEADING line */}
              <div className="col-span-5 flex flex-col justify-center px-2.5 sm:px-5 py-2.5 sm:py-4 border-r-[2.5px] border-[#14101C]">
                <span className="font-display font-black text-[15px] sm:text-[1.7rem] lg:text-[1.95rem] tracking-[-0.05em] text-[#14101C] leading-none whitespace-nowrap">
                  SQUEEZI
                </span>
                <span className="mt-1 sm:mt-1.5 font-mono text-[8px] sm:text-[10.5px] font-bold uppercase tracking-[0.1em] sm:tracking-[0.12em] text-[#14101C]/75 truncate">
                  LEADING: {leadFlavour.name.toUpperCase()}
                </span>
              </div>

              {/* Middle: FOUR-PACK + thin rule + 4 × 330 ML & KEEP COLD */}
              <div className="col-span-5 flex flex-col justify-center px-2.5 sm:px-5 py-2.5 sm:py-4">
                <span className="font-display font-black text-[11px] sm:text-xl tracking-[-0.02em] text-[#14101C] leading-tight whitespace-nowrap">
                  FOUR-PACK
                </span>
                <div className="mt-1.5 sm:mt-2 pt-1 sm:pt-1.5 border-t-[1.5px] border-[#14101C] flex items-center justify-between gap-1 font-mono text-[7.5px] sm:text-[11px] font-bold uppercase tracking-[0.06em] sm:tracking-[0.1em] text-[#14101C] whitespace-nowrap">
                  <span>4 × 330 ML</span>
                  <span>KEEP COLD</span>
                </div>
              </div>

              {/* Right end: Black-and-cream diagonal stripe block */}
              <div
                aria-hidden="true"
                className="col-span-2 hazard-stripes border-l-[2.5px] border-[#14101C]"
              />
            </div>

            {/* Soft blurred shadow beneath the tray on the pink sunburst background */}
            <div
              aria-hidden="true"
              className="mx-auto mt-3 sm:mt-4 w-[92%] h-4 sm:h-5 rounded-full bg-[#14101C]/22 blur-md"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
