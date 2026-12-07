import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

import { FlavourProvider, useFlavour } from './context/FlavourContext';
import { useMouseTracker } from './hooks/useMouseParallax';
import { useScrollProgress } from './hooks/useScrollProgress';
import { FLAVOURS, PALETTE } from './config/theme';

import Navbar from './components/Navbar';
import Hero from './components/Hero';
import FlavourPanels from './components/FlavourPanels';
import WhatsInTheCan from './components/WhatsInTheCan';
import FourPack from './components/FourPack';
import Marquee from './components/Marquee';
import Footer from './components/Footer';

const Scene = lazy(() => import('./components/Scene'));

function detectWebGL() {
  if (typeof window === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Lightweight centered pulsing loader while the lazy Three.js chunk hydrates
 */
function SceneLoader() {
  return (
    <div
      aria-label="Loading 3D can"
      className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center"
    >
      <div className="w-28 h-52 rounded-3xl border-[2.5px] border-[#14101C]/25 bg-[#FFF6E0]/35 backdrop-blur-[2px] animate-pulse flex items-center justify-center">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#14101C]/70">
          CHILLING...
        </span>
      </div>
    </div>
  );
}

/**
 * Organic liquid wave transition bridging full-bleed sections smoothly.
 */
function LiquidWave({ topColor, bottomColor }) {
  return (
    <motion.div
      aria-hidden="true"
      animate={{ backgroundColor: topColor }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-0 w-full overflow-hidden leading-none select-none pointer-events-none -mt-px -mb-px"
    >
      <svg
        viewBox="0 0 1440 116"
        preserveAspectRatio="none"
        className="block w-full h-14 sm:h-20 md:h-24"
      >
        <path
          d="M0,48 C200,106 370,6 600,56 C830,106 1040,10 1280,52 C1370,68 1412,56 1440,44 L1440,120 L0,120 Z"
          fill={bottomColor}
        />
      </svg>
    </motion.div>
  );
}

function SqueeziExperience() {
  const {
    activeFlavour,
    canLabelFlavourId,
    selectFlavour,
    cycleFlavour,
    reducedMotion,
  } = useFlavour();

  useMouseTracker(reducedMotion);
  const { lenisRef } = useScrollProgress(reducedMotion);

  const [hasWebGL] = useState(() => detectWebGL());
  const showcaseRef = useRef(null);

  // Subtle mobile-only ScrollTrigger parallax on Showcase Band watermark & copy so mobile feels alive
  useEffect(() => {
    if (reducedMotion || !showcaseRef.current) return;
    const mm = gsap.matchMedia();
    mm.add('(max-width: 1023px)', () => {
      const section = showcaseRef.current;
      const watermark = section?.querySelector('[data-showcase-watermark]');
      const copy = section?.querySelector('[data-showcase-copy]');

      if (watermark) {
        gsap.fromTo(
          watermark,
          { xPercent: -8 },
          {
            xPercent: 8,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.4,
            },
          }
        );
      }
      if (copy) {
        gsap.fromTo(
          copy,
          { y: 24, opacity: 0.85 },
          {
            y: -10,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.35,
            },
          }
        );
      }
    });
    return () => mm.revert();
  }, [reducedMotion]);

  const handleNavigate = useCallback(
    (href) => {
      if (href === '#top') {
        if (lenisRef.current) lenisRef.current.scrollTo(0, { duration: 1.1 });
        else window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
        return;
      }

      // When navigating to the GSAP-pinned #flavours section from below, scroll straight to
      // its ScrollTrigger start (Panel 01) instead of the bottom of the pin-spacer!
      if (href === '#flavours') {
        const pinnedSt = ScrollTrigger.getAll().find(
          (st) => st.trigger?.id === 'flavours' && st.pin
        );
        if (pinnedSt) {
          if (lenisRef.current) {
            lenisRef.current.scrollTo(pinnedSt.start, { duration: 1.15 });
          } else {
            window.scrollTo({
              top: pinnedSt.start,
              behavior: reducedMotion ? 'auto' : 'smooth',
            });
          }
          return;
        }
      }

      const target = document.querySelector(href);
      if (target) {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(target, { offset: 0, duration: 1.15 });
        } else {
          target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
        }
      }
    },
    [lenisRef, reducedMotion]
  );

  return (
    <div className="relative min-h-screen w-full selection:bg-[#14101C] selection:text-[#FFF6E0]">
      {/* Fixed Transparent 3D WebGL Canvas at z-20 (shared across all sections, never remounted):
          pointer-events-none keeps every pinned button/pill 100% clickable while R3F eventSource
          still raycasts clicks directly onto the 3D can! */}
      {hasWebGL && (
        <Suspense fallback={<SceneLoader />}>
          <div
            className="pointer-events-none fixed inset-0 z-20"
            style={{ touchAction: 'pan-y' }}
          >
            <Scene
              activeFlavour={activeFlavour}
              canLabelFlavourId={canLabelFlavourId}
              onCycleFlavour={cycleFlavour}
              reducedMotion={reducedMotion}
            />
          </div>
        </Suspense>
      )}

      {/* Layer 50: Floating Cream Pill Navbar */}
      <Navbar
        activeFlavour={activeFlavour}
        onSelectFlavour={selectFlavour}
        onNavigate={handleNavigate}
      />

      <main>
        {/* 1. Hero */}
        <Hero onNavigate={handleNavigate} hasWebGL={hasWebGL} />

        {/* Liquid Wave Divider: Hero Flavour -> Dark Green Showcase */}
        <LiquidWave topColor={activeFlavour.bg} bottomColor={PALETTE.darkGreen} />

        {/* 2. Showcase Band */}
        <section
          ref={showcaseRef}
          id="scroll-story"
          className="relative min-h-[76svh] lg:min-h-[115svh] w-full bg-[#0A2E1F] text-[#FFF6E0] py-16 sm:py-24 lg:py-32 px-5 sm:px-8 lg:px-12 overflow-x-clip flex items-center"
        >
          {/* Layer 10 background outline watermark BEHIND the z-20 rotating 3D can */}
          <p
            data-showcase-watermark
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-10 font-display font-black uppercase text-center text-[#FFF6E0]/[0.05] leading-none tracking-[-0.05em] select-none whitespace-nowrap"
            style={{ fontSize: 'clamp(5rem, 20vw, 18rem)' }}
          >
            100% REAL
          </p>

          {/* Layer 30 Foreground Story Copy on Left — can glides cleanly into right stage */}
          <div className="pointer-events-none relative z-30 mx-auto w-full max-w-[1360px]">
            <div data-showcase-copy className="lg:max-w-[56%] flex flex-col gap-6 sm:gap-8">
              <span className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#FF6FA8]">
                01 / THE 330 ML SLIM CAN · SCROLL-SYNCED
              </span>

              <h2 className="font-display font-black text-3xl sm:text-5xl lg:text-[3.3rem] leading-[1.08] tracking-[-0.03em] text-[#FFF6E0]">
                Pressed cold.{' '}
                <span className="text-[#FF6FA8]">Spun in aluminium.</span>{' '}
                Built to turn heads at every angle.
              </h2>

              <p className="max-w-lg text-base sm:text-lg font-medium leading-relaxed text-[#FFF6E0]/80">
                Keep scrolling to watch the can glide, tilt, and rotate 360° — or
                tap any flavour dot in the bar to spin-swap{' '}
                <span className="font-bold text-[#FFF6E0]">
                  {activeFlavour.name}
                </span>{' '}
                mid-air.
              </p>

              <div className="pointer-events-auto flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={cycleFlavour}
                  className="brutal-btn rounded-full bg-[#FFF6E0] text-[#14101C] px-6 py-3 font-display font-extrabold text-xs sm:text-sm"
                >
                  Spin-swap flavour ↻
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('#top')}
                  className="brutal-btn rounded-full px-6 py-3 font-display font-extrabold text-xs sm:text-sm"
                  style={{
                    backgroundColor: activeFlavour.bg,
                    color: '#14101C',
                  }}
                >
                  Back to Hero ↑
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Liquid Wave Divider: Dark Green Showcase -> Flavour Panel 01 Mango */}
        <LiquidWave topColor={PALETTE.darkGreen} bottomColor={FLAVOURS[0].bg} />

        {/* 3. Flavour Panels */}
        <FlavourPanels lenisRef={lenisRef} />

        {/* Liquid Wave Divider: Lime Kick Panel 04 -> Cream Ingredients */}
        <LiquidWave topColor={FLAVOURS[FLAVOURS.length - 1].bg} bottomColor={PALETTE.cream} />

        {/* 4. Ingredients (What's in the Can) */}
        <WhatsInTheCan hasWebGL={hasWebGL} />

        {/* Liquid Wave Divider: Cream Ingredients -> Pink The Range */}
        <LiquidWave topColor={PALETTE.cream} bottomColor={PALETTE.pink} />

        {/* 5. The Range (cans in tray) */}
        <FourPack hasWebGL={hasWebGL} />

        {/* Liquid Wave Divider: Pink The Range -> Dark Green Testimonial Marquee */}
        <LiquidWave topColor={PALETTE.pink} bottomColor={PALETTE.darkGreen} />

        {/* 6. Testimonial Marquee (flows directly into Footer via liquid wave with zero gap) */}
        <Marquee />

        {/* Liquid Wave Divider: Dark Green Marquee -> Cream Footer */}
        <LiquidWave topColor={PALETTE.darkGreen} bottomColor={PALETTE.cream} />
      </main>

      {/* 7. Footer */}
      <Footer onNavigate={handleNavigate} />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <FlavourProvider>
        <SqueeziExperience />
      </FlavourProvider>
    </MotionConfig>
  );
}
