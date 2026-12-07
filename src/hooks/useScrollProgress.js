import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

/**
 * Shared scroll-driven animation state consumed inside Three.js useFrame at 60fps
 * without causing React re-renders during scroll.
 */
export const scrollCanState = {
  progress: 0,
  heroProgress: 0,
  inRangeProgress: 0, // 0 in Hero/Showcase, smoothly 1 inside Flavour Panels
  inIngredientsProgress: 0, // 0 before #inside, smoothly 1 inside What's in the Can
  rangeProgress: 0, // 0..1 across the 4 pinned Flavour Panels
  visibility: 1, // 1 across Hero..Inside on desktop, smoothly 0 entering Four-Pack
  fruitVisibility: 1, // stays 1 on desktop; fades out below Hero on <1024px so stacked text stays unobstructed
  targetX: 0,
  targetY: 0.08,
  targetZ: 0,
  targetRotX: 0.06,
  targetRotY: 0,
  targetRotZ: -0.15,
  targetScale: 0.94,
  hideShadow: 0,
};

/**
 * Called at 60fps by FlavourPanels while scrubbing through the 4 pinned panels
 * so the shared 3D can responds with subtle living tilt and sway.
 */
export function updateRangeCanMotion(rangeProgress, isDesktop = true) {
  scrollCanState.rangeProgress = rangeProgress;
  scrollCanState.inIngredientsProgress = 0;
  scrollCanState.visibility = 1;
  if (!isDesktop) return;

  scrollCanState.inRangeProgress = 1;
  scrollCanState.targetX = 2.08;
  scrollCanState.targetY = 0.04 + Math.sin(rangeProgress * Math.PI * 4) * 0.04;
  scrollCanState.targetZ = 0.14;
  scrollCanState.targetRotX = 0.07 + Math.sin(rangeProgress * Math.PI * 3) * 0.03;
  // Stay oriented front-forward (4π = exact front face) with gentle living sway while
  // mid-spin 360° flavour transitions supply the big dramatic spins!
  scrollCanState.targetRotY = Math.PI * 4 + Math.sin(rangeProgress * Math.PI * 6) * 0.14;
  scrollCanState.targetRotZ = -0.16 + Math.sin(rangeProgress * Math.PI * 6) * 0.045;
  scrollCanState.targetScale = 0.96;
}

/**
 * Initializes Lenis smooth scrolling synced to GSAP ScrollTrigger and chains
 * smooth zero-jump scroll regions across Hero -> Showcase Band -> Flavour Panels.
 */
export function useScrollProgress(reducedMotion = false) {
  const lenisRef = useRef(null);

  useEffect(() => {
    let lenis = null;
    let onTick = null;

    if (!reducedMotion) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        syncTouch: true,
        syncTouchLerp: 0.085,
        touchInertiaExponent: 1.5,
        touchMultiplier: 1.35,
      });
      lenisRef.current = lenis;
      lenis.on('scroll', ScrollTrigger.update);

      onTick = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(onTick);
      gsap.ticker.lagSmoothing(0);
    }

    const computeHeroY = () => {
      const stage = document.querySelector('[data-can-stage]');
      const vh = window.innerHeight || 900;
      if (!stage) return 0.06;
      const rect = stage.getBoundingClientRect();
      const centerNorm = (rect.top + rect.height / 2) / vh - 0.5;
      return -centerNorm * 3.8 - 0.08;
    };

    const easeInOut = gsap.parseEase('power2.inOut');

    const ctx = gsap.context(() => {
      // Region A: Hero (#top) -> Showcase Band (#scroll-story)
      // Preserves the exact approved Hero & Showcase choreography.
      ScrollTrigger.create({
        trigger: '#top',
        start: 'top top',
        endTrigger: '#scroll-story',
        end: 'top top',
        scrub: true,
        refreshPriority: 3,
        onUpdate: (self) => {
          const p = self.progress;
          const vw = window.innerWidth;
          const isDesktop = vw >= 1024;
          const heroBaseY = computeHeroY();
          const ep = easeInOut(p);

          scrollCanState.heroProgress = p;
          scrollCanState.inRangeProgress = 0;
          scrollCanState.inIngredientsProgress = 0;
          scrollCanState.visibility = 1;

          if (reducedMotion) {
            scrollCanState.targetX = isDesktop ? gsap.utils.interpolate(0, 2.15, ep) : 0;
            scrollCanState.targetY = heroBaseY;
            scrollCanState.targetZ = 0;
            scrollCanState.targetRotX = 0.05;
            scrollCanState.targetRotY = 0;
            scrollCanState.targetRotZ = -0.15;
            scrollCanState.targetScale = isDesktop ? 0.94 : 0.78;
            return;
          }

          if (isDesktop) {
            scrollCanState.visibility = 1;
            scrollCanState.fruitVisibility = 1;
            const glideRight = Math.sin(Math.min(1, p * 1.15) * Math.PI * 0.5);
            scrollCanState.targetX = glideRight * 2.15;
            scrollCanState.targetY = gsap.utils.interpolate(heroBaseY, -0.04, ep);
            scrollCanState.targetZ = gsap.utils.interpolate(0, 0.25, Math.sin(p * Math.PI));
            scrollCanState.targetRotX = gsap.utils.interpolate(0.06, 0.24, ep);
            scrollCanState.targetRotY = p * Math.PI * 3.0;
            scrollCanState.targetRotZ = gsap.utils.interpolate(-0.15, -0.32, ep);
            scrollCanState.targetScale = gsap.utils.interpolate(0.94, 0.9, ep);
          } else {
            // Tablet/Mobile (<1024px): keep Hero lively on scroll and cleanly fade out fixed floating can + fruit
            // before Showcase copy reaches center stage, so text stays 100% unobstructed!
            const fadeOut = Math.max(0, 1 - p * 2.2);
            scrollCanState.visibility = fadeOut;
            scrollCanState.fruitVisibility = Math.max(0, 1 - p * 2.6);
            scrollCanState.targetX = 0;
            scrollCanState.targetY = heroBaseY + p * 0.55;
            scrollCanState.targetZ = 0;
            scrollCanState.targetRotX = 0.06 + ep * 0.22;
            scrollCanState.targetRotY = p * Math.PI * 2.2;
            scrollCanState.targetRotZ = -0.14 - ep * 0.18;
            scrollCanState.targetScale = vw < 640 ? 0.62 : 0.64;
          }
        },
      });

      // Region B: Showcase Band -> Flavour Panels (#flavours) entry handoff
      // Starts at Region A's exact end values -> ZERO jump when crossing wave divider!
      const flavoursEl = document.querySelector('#flavours');
      if (flavoursEl) {
        ScrollTrigger.create({
          trigger: flavoursEl,
          start: 'top bottom',
          end: 'top top',
          scrub: true,
          refreshPriority: 2,
          onUpdate: (self) => {
            const p = self.progress;
            const vw = window.innerWidth;
            const isDesktop = vw >= 1024;
            const ep = easeInOut(p);

            scrollCanState.inRangeProgress = ep;
            scrollCanState.inIngredientsProgress = 0;
            scrollCanState.visibility = 1;

            if (reducedMotion) {
              scrollCanState.targetX = isDesktop ? 2.08 : 0;
              scrollCanState.targetY = isDesktop ? 0.04 : -0.68;
              scrollCanState.targetZ = 0.14;
              scrollCanState.targetRotX = 0.06;
              scrollCanState.targetRotY = 0;
              scrollCanState.targetRotZ = -0.16;
              scrollCanState.targetScale = isDesktop ? 0.96 : 0.68;
              return;
            }

            if (isDesktop) {
              scrollCanState.visibility = 1;
              scrollCanState.fruitVisibility = 1;
              scrollCanState.targetX = gsap.utils.interpolate(2.15, 2.08, ep);
              scrollCanState.targetY = gsap.utils.interpolate(-0.04, 0.04, ep);
              scrollCanState.targetZ = gsap.utils.interpolate(0.25, 0.14, ep);
              scrollCanState.targetRotX = gsap.utils.interpolate(0.24, 0.07, ep);
              // Completes smoothly from 3π (back shown in showcase) to 4π (front face forward for Panel 01!)
              scrollCanState.targetRotY = gsap.utils.interpolate(Math.PI * 3.0, Math.PI * 4.0, ep);
              scrollCanState.targetRotZ = gsap.utils.interpolate(-0.32, -0.16, ep);
              scrollCanState.targetScale = gsap.utils.interpolate(0.9, 0.96, ep);
            } else {
              // Mobile/tablet stacked FlavourPanels: keep fixed overlay hidden so stacked text & ratings stay spotless
              scrollCanState.visibility = 0;
              scrollCanState.fruitVisibility = 0;
            }
          },
        });
      }

      // Region D: Flavour Panels -> What's in the Can (#inside)
      // Glides shared 3D can cleanly to the LEFT column and lies it on its side!
      const insideEl = document.querySelector('#inside');
      if (insideEl) {
        ScrollTrigger.create({
          trigger: insideEl,
          start: 'top bottom',
          end: 'top 14%',
          scrub: true,
          refreshPriority: 0,
          onUpdate: (self) => {
            const p = self.progress;
            const vw = window.innerWidth;
            const isDesktop = vw >= 1024;
            const ep = easeInOut(p);

            scrollCanState.inRangeProgress = 1 - ep;
            scrollCanState.inIngredientsProgress = ep;
            scrollCanState.visibility = 1;

            if (isDesktop) {
              scrollCanState.visibility = 1;
              scrollCanState.fruitVisibility = 1;
              scrollCanState.targetX = gsap.utils.interpolate(2.08, -1.56, ep);
              scrollCanState.targetY = gsap.utils.interpolate(0.04, -0.06, ep);
              scrollCanState.targetZ = gsap.utils.interpolate(0.14, 0.24, ep);
              scrollCanState.targetRotX = gsap.utils.interpolate(0.07, 0.18, ep);
              scrollCanState.targetRotY = gsap.utils.interpolate(
                Math.PI * 4.0,
                reducedMotion ? Math.PI * 4.0 : Math.PI * 4.28,
                ep
              );
              // Lies dynamically on its side (~-70° tilt) well clear of viewport left edge & right text
              scrollCanState.targetRotZ = gsap.utils.interpolate(-0.16, -1.22, ep);
              scrollCanState.targetScale = gsap.utils.interpolate(0.96, 0.86, ep);
            } else {
              const stage = document.querySelector('[data-inside-can-stage]');
              const vh = window.innerHeight || 800;
              let stageY = 0.65;
              if (stage) {
                const r = stage.getBoundingClientRect();
                stageY = -((r.top + r.height / 2) / vh - 0.5) * 3.8;
              }
              // Fade reclining can smoothly into its dedicated upper stage on mobile/tablet with live roll
              scrollCanState.visibility = Math.min(1, Math.max(0, (ep - 0.2) / 0.55));
              scrollCanState.fruitVisibility = 0;
              scrollCanState.targetX = 0;
              scrollCanState.targetY = stageY;
              scrollCanState.targetZ = 0;
              scrollCanState.targetRotX = 0.12 + ep * 0.08;
              scrollCanState.targetRotY = reducedMotion
                ? Math.PI * 4.0
                : Math.PI * 3.8 + ep * Math.PI * 0.5;
              scrollCanState.targetRotZ = -1.22;
              scrollCanState.targetScale = vw < 640 ? 0.58 : 0.62;
            }
          },
        });

        // Subtle longitudinal roll while scrolling through the 4 ingredients
        ScrollTrigger.create({
          trigger: insideEl,
          start: 'top 14%',
          end: 'bottom 68%',
          scrub: true,
          refreshPriority: -1,
          onUpdate: (self) => {
            const p = self.progress;
            const vw = window.innerWidth;
            const isDesktop = vw >= 1024;
            scrollCanState.inRangeProgress = 0;
            scrollCanState.inIngredientsProgress = 1;
            scrollCanState.visibility = 1;

            if (isDesktop) {
              scrollCanState.targetX = -1.56;
              scrollCanState.targetY = gsap.utils.interpolate(-0.06, -0.14, p);
              scrollCanState.targetZ = 0.24;
              scrollCanState.targetRotX = gsap.utils.interpolate(0.18, 0.24, p);
              scrollCanState.targetRotY = reducedMotion
                ? Math.PI * 4.0
                : Math.PI * 4.28 + p * Math.PI * 0.85;
              scrollCanState.targetRotZ = -1.22;
              scrollCanState.targetScale = 0.86;
            } else {
              const stage = document.querySelector('[data-inside-can-stage]');
              const vh = window.innerHeight || 800;
              let stageY = 0.65;
              if (stage) {
                const r = stage.getBoundingClientRect();
                stageY = -((r.top + r.height / 2) / vh - 0.5) * 3.8;
                // Smoothly fade out as the dedicated stage scrolls up toward the navbar
                scrollCanState.visibility = Math.min(1, Math.max(0, (r.bottom - 95) / 130));
              }
              scrollCanState.fruitVisibility = 0;
              scrollCanState.targetX = 0;
              scrollCanState.targetY = stageY;
              scrollCanState.targetRotX = 0.2 + p * 0.08;
              scrollCanState.targetRotY = reducedMotion
                ? Math.PI * 4.0
                : Math.PI * 4.3 + p * Math.PI * 0.9;
              scrollCanState.targetRotZ = -1.22;
              scrollCanState.targetScale = vw < 640 ? 0.58 : 0.62;
            }
          },
        });
      }

      // Region E: What's in the Can -> The Range (#range) smooth handoff
      // Cleanly scales & glides the single floating can away right as the cream-to-pink wave enters!
      const rangeTrayEl = document.querySelector('#range');
      if (rangeTrayEl) {
        ScrollTrigger.create({
          trigger: rangeTrayEl,
          start: 'top 98%',
          end: 'top 62%',
          scrub: true,
          refreshPriority: -2,
          onUpdate: (self) => {
            if (window.innerWidth < 1024) {
              // On mobile/tablet, the can already faded cleanly out above the ingredients;
              // never pop it back in over the range transition!
              scrollCanState.visibility = 0;
              return;
            }
            const p = self.progress;
            const ep = easeInOut(p);
            scrollCanState.visibility = Math.max(0, 1 - ep);
            scrollCanState.targetY = gsap.utils.interpolate(-0.14, -1.8, ep);
            scrollCanState.targetRotZ = gsap.utils.interpolate(-1.22, -0.4, ep);
          },
          onLeave: () => {
            scrollCanState.visibility = 0;
          },
          onEnterBack: () => {
            if (window.innerWidth >= 1024) {
              scrollCanState.visibility = 1;
            }
          },
        });
      }
    });

    const syncInitial = () => {
      const vw = window.innerWidth;
      const isDesktop = vw >= 1024;
      if (window.scrollY < 10) {
        scrollCanState.targetX = 0;
        scrollCanState.targetY = computeHeroY();
        scrollCanState.targetScale = isDesktop ? 0.94 : vw < 640 ? 0.62 : 0.64;
        scrollCanState.inRangeProgress = 0;
        scrollCanState.inIngredientsProgress = 0;
        scrollCanState.visibility = 1;
        scrollCanState.fruitVisibility = 1;
      }
      ScrollTrigger.refresh();
    };

    let lastWidth = window.innerWidth;
    const handleResize = () => {
      const nextWidth = window.innerWidth;
      const isDesktop = nextWidth >= 1024;
      // Ignore vertical-only mobile browser URL-bar resizes so ScrollTrigger never jumps mid-scroll
      if (!isDesktop && nextWidth === lastWidth) return;
      lastWidth = nextWidth;
      syncInitial();
      lenis?.resize();
    };

    const handleOrientationChange = () => {
      lastWidth = window.innerWidth;
      setTimeout(() => {
        syncInitial();
        lenis?.resize();
      }, 150);
    };

    // Guard visibility during rapid direct nav jumps (e.g., Hero -> Range / Footer)
    const syncVisibilityGuard = () => {
      const rangeTray = document.querySelector('#range');
      if (!rangeTray) return;
      const vh = window.innerHeight || 900;
      const rect = rangeTray.getBoundingClientRect();
      if (rect.top < vh * 0.6) {
        scrollCanState.visibility = 0;
      }
    };

    syncInitial();
    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          syncInitial();
          lenis?.resize();
        }
      });
    }

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleOrientationChange, { passive: true });
    window.addEventListener('scroll', syncVisibilityGuard, { passive: true });

    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
      window.removeEventListener('scroll', syncVisibilityGuard);
      ctx.revert();
      if (onTick) gsap.ticker.remove(onTick);
      if (lenis) lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  return {
    lenisRef,
    scrollState: scrollCanState,
  };
}
