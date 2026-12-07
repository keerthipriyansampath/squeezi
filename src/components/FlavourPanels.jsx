import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FLAVOURS } from '../config/theme';
import { useFlavour } from '../context/FlavourContext';
import { updateRangeCanMotion } from '../hooks/useScrollProgress';

gsap.registerPlugin(ScrollTrigger);

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpRgbHex(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function lerpRgba(a, b, t) {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  const al = (a[3] + (b[3] - a[3]) * t).toFixed(3);
  return `rgba(${r}, ${g}, ${bl}, ${al})`;
}

function DotRatingRow({ label, score }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-[#14101C]/75">
        {label}
      </span>
      <div
        className="flex items-center gap-1.5"
        role="img"
        aria-label={`${label}: ${score} out of 5`}
      >
        {[1, 2, 3, 4, 5].map((dot) => (
          <span
            key={dot}
            className={`w-3.5 h-3.5 rounded-full border-2 border-[#14101C] transition-colors ${
              dot <= score ? 'bg-[#14101C]' : 'bg-transparent'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function PanelContent({ flavour, isPinned }) {
  const longestWord = Math.max(...flavour.panelLines.map((w) => w.length));
  // Clamp font size dynamically for wider names (e.g., "WATERMELON") so text stays strictly
  // inside the left column on desktop AND never overflows 390px mobile screens.
  const headlineSize = isPinned
    ? longestWord >= 9
      ? 'clamp(2.35rem, 4.9vw, 4.55rem)'
      : longestWord >= 6
      ? 'clamp(2.9rem, 6.2vw, 5.75rem)'
      : 'clamp(3.3rem, 7.2vw, 6.5rem)'
    : longestWord >= 9
    ? 'clamp(1.72rem, 7.4vw, 3.8rem)'
    : longestWord >= 6
    ? 'clamp(2.25rem, 9.5vw, 4.5rem)'
    : 'clamp(2.6rem, 11vw, 5rem)';

  return (
    <article
      className={`relative w-full shrink-0 ${
        isPinned ? 'h-screen' : 'min-h-[82svh] pt-16 pb-24 sm:py-20'
      } flex items-center px-5 sm:px-8 lg:px-10`}
      style={!isPinned ? { backgroundColor: flavour.bg } : undefined}
    >
      {/* Stacked mode sunburst per panel */}
      {!isPinned && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div
            className="sunburst-rays absolute w-[220vmax] h-[220vmax] rounded-full"
            style={{
              left: '74%',
              top: '50%',
              '--ray-color': flavour.sunburstRay,
            }}
          />
        </div>
      )}

      <div
        className={`relative z-10 mx-auto w-full max-w-[1360px] h-full flex items-center ${
          isPinned ? 'pt-16 pb-16 lg:pt-20 lg:pb-16' : 'pt-6 pb-4 sm:pt-12 sm:pb-12'
        }`}
      >
        {/* Top-Right Editorial Panel Counter (e.g. 01 / 04) — positioned high-right, clear of can */}
        <div className="hidden lg:flex items-baseline gap-1.5 absolute top-[96px] right-0 text-[#14101C] select-none">
          <span className="font-display font-black text-5xl leading-none tracking-[-0.04em]">
            {flavour.number}
          </span>
          <span className="font-mono text-sm font-bold opacity-70">/ 04</span>
        </div>

        {/* Left Content Column (strictly left <= 53% width so right-orbiting fruit NEVER overlaps text) */}
        <div className="mobile-panel-content w-full lg:w-[53%] max-w-[660px] flex flex-col gap-5 sm:gap-6">
          {/* Eyebrow + Tasting Words + Mobile Counter */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] text-[#14101C]/72">
                02 / THE FLAVOURS
              </span>
              <span className="lg:hidden font-display font-black text-xl text-[#14101C]">
                {flavour.counter}
              </span>
            </div>

            <p className="font-mono text-xs sm:text-[13px] font-bold uppercase tracking-[0.14em] text-[#14101C]">
              NO. {flavour.number} · {flavour.tagline}
            </p>
          </div>

          {/* Huge Flavour Display Name */}
          <h3
            className="font-display font-black uppercase text-[#14101C] leading-[0.9] tracking-[-0.04em]"
            style={{ fontSize: headlineSize }}
          >
            {flavour.panelLines.map((line, i) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h3>

          {/* Short Description */}
          <p className="max-w-[500px] text-sm sm:text-base lg:text-[17px] font-medium leading-[1.58] text-[#14101C]/90">
            {flavour.description}
          </p>

          {/* Three Dot-Rating Rows: Sour, Sweet, Fizz */}
          <div className="flex flex-wrap items-center gap-7 sm:gap-10 pt-1">
            <DotRatingRow label="SOUR" score={flavour.ratings.sour} />
            <DotRatingRow label="SWEET" score={flavour.ratings.sweet} />
            <DotRatingRow label="FIZZ" score={flavour.ratings.fizz} />
          </div>

          {/* Goes With Pairing Line */}
          <div className="pt-3.5 border-t-2 border-[#14101C]/22 flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono text-xs sm:text-[13px] font-bold uppercase tracking-[0.14em] text-[#14101C]">
            <span className="opacity-65">GOES WITH</span>
            <span>{flavour.goesWith}</span>
          </div>
        </div>
      </div>
    </article>
  );
}

/**
 * Four full-screen pinned flavour panels using GSAP ScrollTrigger,
 * reusing the single shared 3D Canvas & aluminium can without remounting.
 */
export default function FlavourPanels({ lenisRef }) {
  const { selectFlavour, reducedMotion } = useFlavour();

  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const bgRef = useRef(null);
  const sunburstRef = useRef(null);
  const scrollTriggerRef = useRef(null);
  const lastActiveIdxRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Desktop GSAP ScrollTrigger pinned 4-panel choreography + continuous colour morphing
  useEffect(() => {
    if (!isDesktop || reducedMotion) return;

    const section = sectionRef.current;
    const track = trackRef.current;
    const bgEl = bgRef.current;
    const raysEl = sunburstRef.current;
    if (!section || !track) return;

    const totalPanels = FLAVOURS.length;
    lastActiveIdxRef.current = 0;

    const ctx = gsap.context(() => {
      const tween = gsap.to(track, {
        xPercent: -100 * (totalPanels - 1),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          pin: true,
          scrub: 0.5,
          anticipatePin: 1,
          refreshPriority: 1,
          end: () => `+=${window.innerHeight * (totalPanels - 0.6)}`,
          onEnter: () => {
            // Ensure Panel 01 (Mango) is cleanly synchronized when entering pinned section
            lastActiveIdxRef.current = 0;
            setActiveIndex(0);
            selectFlavour(FLAVOURS[0].id, { spinIfSame: false });
            updateRangeCanMotion(0, true);
          },
          onEnterBack: () => {
            const last = totalPanels - 1;
            lastActiveIdxRef.current = last;
            setActiveIndex(last);
            selectFlavour(FLAVOURS[last].id, { spinIfSame: false });
            updateRangeCanMotion(1, true);
          },
          onUpdate: (self) => {
            const p = self.progress;
            const scaled = p * (totalPanels - 1);
            const floorIdx = Math.min(Math.floor(scaled), totalPanels - 2);
            const frac = scaled - floorIdx;

            // Smoothly morph background & sunburst ray colours directly at 60fps
            if (bgEl) {
              bgEl.style.backgroundColor = lerpRgbHex(
                FLAVOURS[floorIdx].bg,
                FLAVOURS[floorIdx + 1].bg,
                frac
              );
            }
            if (raysEl) {
              raysEl.style.setProperty(
                '--ray-color',
                lerpRgba(
                  FLAVOURS[floorIdx].sunburstRgb,
                  FLAVOURS[floorIdx + 1].sunburstRgb,
                  frac
                )
              );
            }

            // Keep shared 3D can alive & right-docked
            updateRangeCanMotion(p, true);

            // Trigger 360° mid-spin label swap whenever crossing into a new flavour panel
            const nearestIdx = Math.round(scaled);
            if (nearestIdx !== lastActiveIdxRef.current) {
              lastActiveIdxRef.current = nearestIdx;
              setActiveIndex(nearestIdx);
              selectFlavour(FLAVOURS[nearestIdx].id);
            }
          },
        },
      });

      scrollTriggerRef.current = tween.scrollTrigger;
    }, section);

    return () => {
      scrollTriggerRef.current = null;
      ctx.revert();
    };
  }, [isDesktop, reducedMotion, selectFlavour]);

  // Mobile / reduced-motion: sync active flavour & smooth scroll-driven motion on stacked panels
  useEffect(() => {
    if (isDesktop && !reducedMotion) return;
    const container = sectionRef.current;
    if (!container) return;

    const cards = Array.from(container.querySelectorAll('[data-panel-index]'));
    if (!cards.length) return;

    const activatePanel = (idx) => {
      if (!Number.isNaN(idx) && idx !== lastActiveIdxRef.current) {
        lastActiveIdxRef.current = idx;
        setActiveIndex(idx);
        selectFlavour(FLAVOURS[idx].id);
      }
    };

    if (reducedMotion) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              activatePanel(Number(entry.target.getAttribute('data-panel-index')));
            }
          });
        },
        { threshold: 0.55 }
      );
      cards.forEach((el) => observer.observe(el));
      return () => observer.disconnect();
    }

    // Touch-synced GSAP ScrollTrigger for mobile stacked panels: tracks active flavour & adds gentle scroll depth
    const ctx = gsap.context(() => {
      cards.forEach((card) => {
        const idx = Number(card.getAttribute('data-panel-index'));
        const content = card.querySelector('.mobile-panel-content');

        ScrollTrigger.create({
          trigger: card,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => activatePanel(idx),
          onEnterBack: () => activatePanel(idx),
        });

        if (content) {
          gsap.fromTo(
            content,
            { y: 26, opacity: 0.85 },
            {
              y: -14,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: card,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.35,
              },
            }
          );
        }
      });
    }, container);

    return () => ctx.revert();
  }, [isDesktop, reducedMotion, selectFlavour]);

  const handleSelectPanel = useCallback(
    (idx) => {
      const targetFlavour = FLAVOURS[idx];
      if (!targetFlavour) return;

      const st = scrollTriggerRef.current;
      if (st && isDesktop && !reducedMotion) {
        const targetScrollY =
          st.start + (st.end - st.start) * (idx / (FLAVOURS.length - 1));
        if (lenisRef?.current) {
          lenisRef.current.scrollTo(targetScrollY, { duration: 1.0 });
        } else {
          window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
        }
      } else {
        const panelEl = sectionRef.current?.querySelector(`[data-panel-index="${idx}"]`);
        if (panelEl) {
          if (lenisRef?.current && !reducedMotion) {
            lenisRef.current.scrollTo(panelEl, { offset: 0, duration: 0.95 });
          } else {
            panelEl.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
          }
        }
        lastActiveIdxRef.current = idx;
        setActiveIndex(idx);
        selectFlavour(targetFlavour.id);
      }
    },
    [isDesktop, reducedMotion, lenisRef, selectFlavour]
  );

  // Stacked responsive fallback on mobile/tablet or prefers-reduced-motion
  if (!isDesktop || reducedMotion) {
    return (
      <section ref={sectionRef} id="flavours" className="relative w-full">
        {FLAVOURS.map((flavour, idx) => (
          <div
            key={flavour.id}
            data-panel-index={idx}
            className="relative overflow-hidden"
          >
            <PanelContent flavour={flavour} isPinned={false} />
          </div>
        ))}

        {/* Compact clickable flavour jump pill bar */}
        <div className="sticky bottom-3 z-30 flex justify-center sm:justify-end px-4 pb-4 -mt-14 pointer-events-none">
          <div
            role="tablist"
            aria-label="Flavour panel selector"
            className="pointer-events-auto inline-flex flex-wrap items-center gap-1 rounded-full bg-[#FFF6E0]/95 brutal-pill p-1.5"
          >
            {FLAVOURS.map((flavour, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={flavour.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectPanel(idx)}
                  className={`rounded-full px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] cursor-pointer flex items-center gap-1.5 transition-colors ${
                    isActive
                      ? 'bg-[#14101C] text-[#FFF6E0]'
                      : 'text-[#14101C]/80 hover:bg-[#14101C]/10'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-[#14101C] shrink-0"
                    style={{ backgroundColor: flavour.dotColor }}
                  />
                  <span>{flavour.number}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      id="flavours"
      className="relative w-full h-screen overflow-hidden"
    >
      {/* Smoothly colour-morphing background layer */}
      <div
        ref={bgRef}
        className="absolute inset-0"
        style={{ backgroundColor: FLAVOURS[0].bg }}
      />

      {/* Sunburst ray pattern centered behind the right-docked 3D can */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          ref={sunburstRef}
          className="sunburst-rays absolute w-[220vmax] h-[220vmax] rounded-full"
          style={{
            left: '74%',
            top: '50%',
            '--ray-color': FLAVOURS[0].sunburstRay,
          }}
        />
      </div>

      {/* Horizontal 4-panel pinned slider track (w-full so xPercent: -300 shifts exactly 3 viewports) */}
      <div ref={trackRef} className="relative z-10 flex h-full w-full will-change-transform">
        {FLAVOURS.map((flavour) => (
          <PanelContent key={flavour.id} flavour={flavour} isPinned={true} />
        ))}
      </div>

      {/* Bottom HUD Bar: Scroll Prompt + Bottom-Right Clickable Active Flavour Pill Indicator */}
      <div className="pointer-events-none absolute bottom-6 left-0 right-0 z-30 px-6 lg:px-10">
        <div className="mx-auto max-w-[1360px] flex items-center justify-between gap-4">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#14101C]/78">
            {activeIndex < FLAVOURS.length - 1
              ? 'KEEP SCROLLING · THE NEXT FLAVOUR POURS IN →'
              : 'ALL FOUR POURED · TAP A FLAVOUR TO REVISIT'}
          </span>

          <div
            role="tablist"
            aria-label="Active flavour panel indicator"
            className="pointer-events-auto flex items-center gap-1 rounded-full bg-[#FFF6E0]/95 brutal-pill p-1.5"
          >
            {FLAVOURS.map((flavour, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={flavour.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectPanel(idx)}
                  className={`rounded-full px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.07em] transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#14101C] ${
                    isActive
                      ? 'bg-[#14101C] text-[#FFF6E0]'
                      : 'text-[#14101C]/80 hover:text-[#14101C] hover:bg-[#14101C]/10'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-[#14101C] shrink-0"
                    style={{ backgroundColor: flavour.dotColor }}
                  />
                  <span>
                    {flavour.number} {flavour.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
