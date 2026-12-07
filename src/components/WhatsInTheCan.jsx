import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { INGREDIENTS } from '../config/theme';
import { useFlavour } from '../context/FlavourContext';
import RealFruitBadge from './RealFruitBadge';

gsap.registerPlugin(ScrollTrigger);

/**
 * Section: WHAT'S IN THE CAN (cream #FFF6E0)
 * Left side reserves open stage where the shared 3D aluminium can lies on its side;
 * right side reveals each of the four ingredients one by one as you scroll.
 */
export default function WhatsInTheCan({ hasWebGL }) {
  const { activeFlavour, reducedMotion } = useFlavour();
  const sectionRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (reducedMotion) return;

    const rows = listRef.current?.querySelectorAll('.ingredient-item');
    if (!rows?.length) return;

    const ctx = gsap.context(() => {
      rows.forEach((row) => {
        gsap.fromTo(
          row,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: row,
              start: 'top 94%',
              toggleActions: 'play none none reverse',
              fastScrollEnd: true,
            },
          }
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      ref={sectionRef}
      id="inside"
      className="relative min-h-[90svh] sm:min-h-[96svh] w-full bg-[#FFF6E0] text-[#14101C] pt-16 pb-14 sm:pt-28 sm:pb-20 lg:pt-28 lg:pb-20 px-5 sm:px-8 lg:px-10 overflow-x-clip flex items-center"
    >
      <div className="relative z-30 mx-auto w-full max-w-[1360px] grid grid-cols-1 lg:grid-cols-12 items-center gap-8 sm:gap-10 lg:gap-10">
        {/* Left Stage: Open space for the shared reclining 3D slim aluminium can */}
        <div
          data-inside-can-stage
          className="lg:col-span-5 relative flex items-center justify-center min-h-[220px] sm:min-h-[300px] lg:min-h-[460px] pointer-events-none"
        >
          {/* Subtle rotating HTML/CSS "100% real fruit" badge cleanly tucked above the reclining can */}
          <div className="hidden lg:block absolute top-[2%] left-[2%] -rotate-12">
            <RealFruitBadge reducedMotion={reducedMotion} />
          </div>

          {/* Static PNG fallback ONLY when WebGL is unavailable */}
          {!hasWebGL && (
            <img
              src="/images/can-fallback.png"
              alt={`SQUEEZI ${activeFlavour.name} 330ml slim can lying on its side`}
              width={240}
              height={425}
              className="w-[170px] sm:w-[210px] h-auto -rotate-[70deg] drop-shadow-[8px_12px_18px_rgba(20,16,28,0.2)]"
            />
          )}
        </div>

        {/* Right Column: Heading + Sequential Scroll-Revealed Ingredient List */}
        <div className="lg:col-span-7 flex flex-col">
          <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] text-[#14101C]/65 mb-3">
            03 / WHAT&apos;S IN THE CAN
          </span>

          <h2 className="font-display font-black text-3xl sm:text-4xl lg:text-[3.05rem] leading-[1.03] tracking-[-0.035em] text-[#14101C] mb-7 sm:mb-8">
            Four things.
            <br />
            That is the
            <br />
            whole list.
          </h2>

          <div
            ref={listRef}
            className="flex flex-col border-t-[2.5px] border-[#14101C]"
          >
            {INGREDIENTS.map((item) => (
              <div
                key={item.name}
                className="ingredient-item grid grid-cols-12 items-baseline gap-3 sm:gap-5 py-4 sm:py-5 border-b-[2px] border-[#14101C]/20 last:border-b-[2.5px] last:border-[#14101C]"
              >
                <div className="col-span-4 sm:col-span-3">
                  <span
                    className="font-display font-black text-2xl sm:text-3xl lg:text-[2.2rem] leading-none tracking-[-0.04em]"
                    style={{ color: item.accent }}
                  >
                    {item.percent}
                  </span>
                </div>

                <div className="col-span-8 sm:col-span-9 flex flex-col gap-1">
                  <h3 className="font-display font-extrabold text-base sm:text-lg text-[#14101C] leading-tight">
                    {item.name}
                  </h3>
                  <p className="text-sm sm:text-[15px] font-medium leading-snug text-[#14101C]/78">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-5 font-mono text-[10px] sm:text-xs font-bold uppercase tracking-[0.14em] text-[#14101C]/65">
            PER 330 ML SLIM CAN · 14 KCAL · 0 G ADDED SUGAR · 100% REAL FRUIT · ZERO SWEETENERS
          </p>
        </div>
      </div>
    </section>
  );
}
