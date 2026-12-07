import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { FLAVOURS } from '../config/theme';
import { useReducedMotion } from '../hooks/useReducedMotion';

/**
 * Shared imperative spin/motion impulse read at 60fps by Three.js useFrame
 * so flavour switches trigger a snappy 360° spin without extra React re-renders.
 */
export const canSpinRef = {
  remainingSpin: 0,
  spinSpeed: 8.5,
};

const FlavourContext = createContext(null);

export function FlavourProvider({ children }) {
  const reducedMotion = useReducedMotion();
  const [activeFlavourId, setActiveFlavourId] = useState(FLAVOURS[0].id);
  const [canLabelFlavourId, setCanLabelFlavourId] = useState(FLAVOURS[0].id);

  const activeIdRef = useRef(activeFlavourId);
  const swapTimerRef = useRef(null);

  useEffect(() => {
    activeIdRef.current = activeFlavourId;
  }, [activeFlavourId]);

  const activeFlavour = useMemo(
    () => FLAVOURS.find((f) => f.id === activeFlavourId) || FLAVOURS[0],
    [activeFlavourId]
  );

  // Sync page root background & theme-color smoothly with active flavour
  useEffect(() => {
    document.documentElement.style.backgroundColor = activeFlavour.bg;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', activeFlavour.bg);
  }, [activeFlavour]);

  useEffect(() => {
    return () => {
      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
    };
  }, []);

  /**
   * Switches flavour: immediately begins page/light/fruit theme transition,
   * spins the 3D can 360 degrees quickly, and swaps the label texture mid-spin.
   */
  const selectFlavour = useCallback(
    (nextId, options = {}) => {
      const { spinIfSame = true } = options;
      if (nextId === activeIdRef.current) {
        if (spinIfSame && !reducedMotion) {
          canSpinRef.remainingSpin = Math.min(
            canSpinRef.remainingSpin + Math.PI * 2,
            Math.PI * 2.5
          );
        }
        return;
      }

      setActiveFlavourId(nextId);

      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);

      if (reducedMotion) {
        setCanLabelFlavourId(nextId);
        return;
      }

      // Fast 360° spin (2π radians, clamped on rapid scroll); swap texture right at ~180° (~175ms in)
      canSpinRef.remainingSpin = Math.min(
        canSpinRef.remainingSpin + Math.PI * 2,
        Math.PI * 2.5
      );
      swapTimerRef.current = setTimeout(() => {
        setCanLabelFlavourId(nextId);
      }, 175);
    },
    [reducedMotion]
  );

  const cycleFlavour = useCallback(() => {
    const idx = FLAVOURS.findIndex((f) => f.id === activeIdRef.current);
    const next = FLAVOURS[(idx + 1) % FLAVOURS.length];
    selectFlavour(next.id);
  }, [selectFlavour]);

  const value = useMemo(
    () => ({
      flavours: FLAVOURS,
      activeFlavourId,
      activeFlavour,
      canLabelFlavourId,
      selectFlavour,
      cycleFlavour,
      reducedMotion,
    }),
    [
      activeFlavourId,
      activeFlavour,
      canLabelFlavourId,
      selectFlavour,
      cycleFlavour,
      reducedMotion,
    ]
  );

  return (
    <FlavourContext.Provider value={value}>{children}</FlavourContext.Provider>
  );
}

export function useFlavour() {
  const ctx = useContext(FlavourContext);
  if (!ctx) {
    throw new Error('useFlavour must be used within a FlavourProvider');
  }
  return ctx;
}
