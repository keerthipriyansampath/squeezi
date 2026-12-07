import { useEffect, useRef } from 'react';

/**
 * Shared ref-based normalized mouse position (-1..1) so 60fps animation loops
 * (Three.js useFrame & parallax DOM updates) read smoothly without causing React re-renders.
 */
export const mousePointerRef = {
  targetX: 0,
  targetY: 0,
  x: 0,
  y: 0,
};

export function useMouseTracker(disabled = false) {
  useEffect(() => {
    if (disabled) {
      mousePointerRef.targetX = 0;
      mousePointerRef.targetY = 0;
      return;
    }

    const handleMove = (e) => {
      mousePointerRef.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      mousePointerRef.targetY = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const handleLeave = () => {
      mousePointerRef.targetX = 0;
      mousePointerRef.targetY = 0;
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('pointerleave', handleLeave);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerleave', handleLeave);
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
