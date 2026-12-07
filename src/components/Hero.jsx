import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { BRAND } from '../config/theme';
import { useFlavour } from '../context/FlavourContext';
import { SunburstBackground } from './ui/SunburstBackground';
import FlavourPicker from './FlavourPicker';
import RealFruitBadge from './RealFruitBadge';

/**
 * Layered depth Hero:
 * - z-0: Sunburst rays + smooth theme colour background
 * - z-10: Giant SQUEEZI wordmark (renders BEHIND the fixed z-20 3D aluminium can)
 * - z-20: Fixed transparent R3F <Scene /> (mounted in App)
 * - z-30: Foreground micro-bar, rotating HTML/CSS "100% real fruit" badge,
 *         headline, CTAs, scroll cue & FlavourPicker (renders IN FRONT of the can)
 *
 * Notice: No z-index or transform on the outer <section> so children share the root
 * stacking context with the fixed z-20 WebGL Scene!
 */
export default function Hero({ onNavigate, hasWebGL }) {
  const { activeFlavour, selectFlavour, cycleFlavour, reducedMotion } = useFlavour();

  return (
    <motion.section
      id="top"
      animate={{ backgroundColor: activeFlavour.bg }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="relative min-h-[100svh] w-full overflow-x-clip flex flex-col justify-between pt-[76px] sm:pt-[96px] pb-5 sm:pb-8 px-4 sm:px-8 lg:px-10"
    >
      {/* Layer 0: Radial Sunburst matching active flavour */}
      <SunburstBackground
        rayColor={activeFlavour.sunburstRay}
        centerX="50%"
        centerY="46%"
        className="z-0"
      />

      {/* Layer 30: Top Micro-Metadata Strip (foreground, IN FRONT of canvas) */}
      <div className="pointer-events-none relative z-30 mx-auto w-full max-w-[1360px] flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] sm:text-xs font-bold uppercase tracking-[0.16em] text-[#14101C]/85">
        <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1">
          <span>FRESH-PRESSED JUICE</span>
          <span className="opacity-45">/</span>
          <span>SMALL BATCH</span>
          <span className="hidden sm:inline opacity-45">/</span>
          <span className="hidden sm:inline">CANNED COLD</span>
        </div>
        <div className="flex items-center gap-2">
          <span>NO. {activeFlavour.number} OF 04</span>
          <span className="opacity-45">/</span>
          <span>{activeFlavour.shortName}</span>
        </div>
      </div>

      {/* Center Stage Anchor: reserves clean vertical room for the 3D can */}
      <div
        data-can-stage
        className="relative my-auto min-h-[240px] sm:min-h-[405px] lg:min-h-[430px] flex items-center justify-center"
      >
        {/* Layer 10: Giant Edge-to-Edge SQUEEZI Wordmark — BEHIND the z-20 3D Can */}
        <p
          aria-hidden="true"
          className="pointer-events-none relative z-10 font-display font-black uppercase text-[#14101C] select-none text-center leading-[0.84] tracking-[-0.055em] whitespace-nowrap text-[clamp(2.85rem,14.8vw,3.6rem)] sm:text-[clamp(3.15rem,15.6vw,15.2rem)]"
        >
          {BRAND.name}
        </p>

        {/* Layer 30: HTML/CSS Rotating Circular Badge Sticker — IN FRONT of the 3D Can */}
        <div className="pointer-events-none absolute z-30 left-1/2 top-[4%] sm:top-[12%] translate-x-[48px] sm:translate-x-[72px] lg:translate-x-[82px]">
          <RealFruitBadge reducedMotion={reducedMotion} />
        </div>

        {/* Static PNG fallback ONLY when WebGL is unavailable */}
        {!hasWebGL && (
          <button
            type="button"
            onClick={cycleFlavour}
            aria-label={`SQUEEZI ${activeFlavour.name} can — tap to switch flavour`}
            className="relative z-20 -ml-[100%] cursor-pointer bg-transparent border-0 p-0 animate-can-float"
          >
            <img
              src="/images/can-fallback.png"
              alt={`SQUEEZI ${activeFlavour.name} 330ml slim can`}
              width={240}
              height={425}
              className="w-[180px] sm:w-[220px] lg:w-[248px] h-auto -rotate-[8deg] drop-shadow-[10px_18px_20px_rgba(20,16,28,0.28)]"
            />
          </button>
        )}
      </div>

      {/* Layer 30: Bottom Three-Zone Foreground HUD (IN FRONT of z-20 canvas) */}
      <div className="pointer-events-none relative z-30 mx-auto w-full max-w-[1360px] grid grid-cols-1 lg:grid-cols-12 items-end gap-3.5 sm:gap-5 lg:gap-4">
        {/* Bottom-Left: Foreground Headline, Two-Line Subtext & Brutalist CTAs */}
        <div className="lg:col-span-5 flex flex-col gap-2.5 sm:gap-3">
          <h1 className="font-display font-black text-[1.55rem] sm:text-[2.1rem] lg:text-[2.15rem] xl:text-[2.45rem] leading-[1.04] tracking-[-0.035em] text-[#14101C]">
            <span className="block sm:whitespace-nowrap">{BRAND.heroHeadline[0]}</span>
            <span className="block sm:whitespace-nowrap">{BRAND.heroHeadline[1]}</span>
          </h1>

          <p className="max-w-[500px] text-[13.5px] sm:text-[15px] font-medium leading-[1.48] sm:leading-[1.5] text-[#14101C]/90">
            {BRAND.heroSubtext[0]}
            <br className="hidden sm:inline" /> {BRAND.heroSubtext[1]}
          </p>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
            <motion.button
              type="button"
              onClick={() => onNavigate?.('#flavours', 'Flavours')}
              animate={{
                backgroundColor: activeFlavour.accent,
                color: activeFlavour.accentText,
              }}
              transition={{ duration: 0.35 }}
              className="brutal-btn rounded-full h-[44px] sm:h-[54px] px-4 sm:px-7 font-display font-extrabold text-[11px] sm:text-sm tracking-tight whitespace-nowrap"
            >
              Meet the flavours
            </motion.button>

            <button
              type="button"
              onClick={() => onNavigate?.('#inside', 'Inside')}
              className="brutal-btn rounded-full h-[44px] sm:h-[54px] bg-[#FFF6E0] text-[#14101C] px-4 sm:px-7 font-display font-extrabold text-[11px] sm:text-sm tracking-tight whitespace-nowrap"
            >
              See what&apos;s inside
            </button>
          </div>
        </div>

        {/* Bottom-Centre: Volume + Mono Scroll Cue */}
        <div className="lg:col-span-3 flex flex-row items-center justify-between gap-2 lg:flex-col lg:items-center lg:justify-end text-left lg:text-center pb-0.5 sm:pb-1">
          <span className="font-display font-black text-sm sm:text-lg text-[#14101C] tracking-tight shrink-0">
            {BRAND.volume}
          </span>
          <span className="lg:mt-1 inline-flex items-center gap-1.5 font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#14101C]/82">
            {BRAND.scrollCue}
            <ArrowDown className="w-3.5 h-3.5 animate-bounce shrink-0" />
          </span>
        </div>

        {/* Bottom-Right: Interactive Flavour Picker */}
        <div className="pointer-events-auto lg:col-span-4 flex lg:justify-end">
          <FlavourPicker
            activeFlavourId={activeFlavour.id}
            onSelectFlavour={selectFlavour}
          />
        </div>
      </div>
    </motion.section>
  );
}
