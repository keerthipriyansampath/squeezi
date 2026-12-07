import { useEffect, useRef } from 'react';

/**
 * Shared ref-based normalized pointer/parallax position (-1..1) so 60fps animation loops
 * (Three.js useFrame & parallax DOM updates) read smoothly without causing React re-renders.
 * - Desktop (>=1024px fine pointer): driven by mouse cursor position (unchanged).
 * - Mobile / touch screens: driven by touch gestures, scroll position & velocity, and subtle ambient drift.
 */
export const mousePointerRef = {
  targetX: 0,
  targetY: 0,
  x: 0,
  y: 0,
};

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function isMobileOrTouch() {
  if (typeof window === 'undefined') return false;
  return (
    window.innerWidth < 1024 ||
    window.matchMedia('(pointer: coarse)').matches ||
    window.matchMedia('(hover: none)').matches
  );
}

export function useMouseTracker(disabled = false) {
  useEffect(() => {
    if (disabled) {
      mousePointerRef.targetX = 0;
      mousePointerRef.targetY = 0;
      mousePointerRef.x = 0;
      mousePointerRef.y = 0;
      return;
    }

    let isTouching = false;
    let touchDriven = false;
    let touchX = 0;
    let touchY = 0;
    let lastScrollY = window.scrollY || 0;
    let scrollVel = 0;
    let rafId = null;
    let lastTime = performance.now();

    const startMobileLoop = () => {
      if (rafId !== null) return;
      lastTime = performance.now();

      const tick = (now) => {
        if (!isMobileOrTouch() && !touchDriven) {
          rafId = null;
          return;
        }

        const dt = Math.min((now - lastTime) * 0.001, 0.05);
        lastTime = now;
        const t = now * 0.001;

        const currentScrollY = window.scrollY || 0;
        const dy = currentScrollY - lastScrollY;
        lastScrollY = currentScrollY;

        // Smooth scroll velocity impulse (gives tactile tilt on touch swipes & inertia)
        const instantVel = clamp(dy / 28, -1, 1);
        const velBlend = 1 - Math.exp(-10 * dt);
        scrollVel += (instantVel - scrollVel) * velBlend;
        if (Math.abs(dy) < 0.05) {
          scrollVel *= Math.exp(-5.5 * dt);
        }

        // Smooth decay of touch offset after finger lift so elements spring back organically
        if (!isTouching) {
          const decay = Math.exp(-4.2 * dt);
          touchX *= decay;
          touchY *= decay;
          if (Math.abs(touchX) < 0.002) touchX = 0;
          if (Math.abs(touchY) < 0.002) touchY = 0;
          if (!isMobileOrTouch() && touchX === 0 && touchY === 0) {
            touchDriven = false;
            mousePointerRef.targetX = 0;
            mousePointerRef.targetY = 0;
            rafId = null;
            return;
          }
        }

        // Scroll-driven sway (continuous gentle arc as user scrolls through sections)
        const scrollWaveX = isMobileOrTouch() ? Math.sin(currentScrollY * 0.0055) * 0.48 : 0;
        const scrollWaveY = isMobileOrTouch()
          ? Math.cos(currentScrollY * 0.0042) * 0.28 + scrollVel * 0.58
          : 0;

        // Subtle ambient breathing sway so mobile feels alive even while stationary
        const ambientX = isMobileOrTouch() ? Math.sin(t * 0.65) * 0.16 : 0;
        const ambientY = isMobileOrTouch() ? Math.cos(t * 0.52) * 0.12 : 0;

        // Blend touch input strongly while touching; smoothly yield to scroll + ambient otherwise
        const combinedX = clamp(touchX * 0.85 + scrollWaveX + ambientX, -1, 1);
        const combinedY = clamp(touchY * 0.85 + scrollWaveY + ambientY, -1, 1);

        mousePointerRef.targetX = combinedX;
        mousePointerRef.targetY = combinedY;
        mousePointerRef.x += (combinedX - mousePointerRef.x) * (1 - Math.exp(-8 * dt));
        mousePointerRef.y += (combinedY - mousePointerRef.y) * (1 - Math.exp(-8 * dt));

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    };

    const stopMobileLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const handlePointerMove = (e) => {
      if (e.pointerType === 'touch') {
        const vw = window.innerWidth || 1;
        const vh = window.innerHeight || 1;
        touchX = clamp((e.clientX / vw) * 2 - 1, -1, 1);
        touchY = clamp((e.clientY / vh) * 2 - 1, -1, 1);
        isTouching = true;
        touchDriven = true;
        startMobileLoop();
        return;
      }

      // Desktop fine mouse pointer: preserve exact original behavior
      if (!isMobileOrTouch()) {
        touchDriven = false;
        stopMobileLoop();
        mousePointerRef.targetX = (e.clientX / window.innerWidth) * 2 - 1;
        mousePointerRef.targetY = (e.clientY / window.innerHeight) * 2 - 1;
      }
    };

    const handlePointerLeave = () => {
      if (!isMobileOrTouch() && !touchDriven) {
        mousePointerRef.targetX = 0;
        mousePointerRef.targetY = 0;
      }
    };

    const handleTouchStartOrMove = (e) => {
      const touch = e.touches?.[0];
      if (!touch) return;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      touchX = clamp((touch.clientX / vw) * 2 - 1, -1, 1);
      touchY = clamp((touch.clientY / vh) * 2 - 1, -1, 1);
      isTouching = true;
      touchDriven = true;
      startMobileLoop();
    };

    const handleTouchEnd = () => {
      isTouching = false;
    };

    const handleResize = () => {
      if (isMobileOrTouch()) {
        startMobileLoop();
      } else {
        stopMobileLoop();
        isTouching = false;
        touchX = 0;
        touchY = 0;
        scrollVel = 0;
        mousePointerRef.targetX = 0;
        mousePointerRef.targetY = 0;
      }
    };

    if (isMobileOrTouch()) {
      startMobileLoop();
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('touchstart', handleTouchStartOrMove, { passive: true });
    window.addEventListener('touchmove', handleTouchStartOrMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      stopMobileLoop();
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('touchstart', handleTouchStartOrMove);
      window.removeEventListener('touchmove', handleTouchStartOrMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('resize', handleResize);
    };
  }, [disabled]);
}

/**
 * Lightweight RAF parallax hook that shifts an element ref based on global mousePointerRef.
 */
export function useElementParallax(strength = 18, disabled = false) {
  const ref = useRef(null);

  useEffect(() => {
    if (disabled) return;
    let rafId;
    let cx = 0;
    let cy = 0;

    const tick = () => {
      cx += (mousePointerRef.targetX * strength - cx) * 0.08;
      cy += (mousePointerRef.targetY * strength - cy) * 0.08;
      if (ref.current) {
        ref.current.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [strength, disabled]);

  return ref;
}
