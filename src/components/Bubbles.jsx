import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mousePointerRef } from '../hooks/useMouseParallax';
import { scrollCanState } from '../hooks/useScrollProgress';

/**
 * Tiny glossy 3D bubble spheres rising slowly around the can.
 * Uses a single InstancedMesh for ultra-low draw calls and smooth 60fps performance.
 */
export default function Bubbles({ isMobile = false, reducedMotion = false }) {
  const count = isMobile ? 6 : 24;
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const bubbles = useMemo(() => {
    let seed = 9871;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const spreadX = isMobile ? 1.45 : 5.8;
    const spreadY = isMobile ? 3.0 : 4.4;
    const baseYOffset = isMobile ? 0.35 : 0;

    return Array.from({ length: count }).map(() => ({
      x: (rand() - 0.5) * spreadX,
      y: (rand() - 0.5) * spreadY + baseYOffset,
      z: (rand() - 0.5) * (isMobile ? 1.2 : 2.4) - 0.2,
      radius: 0.02 + rand() * (isMobile ? 0.036 : 0.048),
      speed: 0.18 + rand() * 0.26,
      phase: rand() * Math.PI * 2,
      wobbleAmp: 0.05 + rand() * 0.1,
    }));
  }, [count, isMobile]);

  useFrame((state, rawDelta) => {
    if (!meshRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();
    const mx = reducedMotion ? 0 : mousePointerRef.targetX * 0.22;
    const my = reducedMotion ? 0 : mousePointerRef.targetY * 0.16;
    const vis = scrollCanState.visibility ?? 1;

    meshRef.current.visible = vis > 0.02;
    if (vis <= 0.02) return;

    const topBound = isMobile ? 1.85 : 2.35;
    const bottomBound = isMobile ? -1.15 : -2.35;

    for (let i = 0; i < count; i++) {
      const b = bubbles[i];
      if (!reducedMotion) {
        b.y += b.speed * delta;
        if (b.y > topBound) {
          b.y = bottomBound;
        }
      }

      const wx = reducedMotion ? 0 : Math.sin(t * 1.1 + b.phase) * b.wobbleAmp;
      dummy.position.set(b.x + wx - mx, b.y + my, b.z);
      dummy.scale.setScalar(b.radius * vis);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh key={isMobile ? 'm-bubbles' : 'd-bubbles'} ref={meshRef} args={[null, null, count]}>
      <sphereGeometry args={[1, isMobile ? 8 : 16, isMobile ? 8 : 16]} />
      {isMobile ? (
        <meshStandardMaterial
          color="#ffffff"
          metalness={0.22}
          roughness={0.08}
          transparent
          opacity={0.4}
          envMapIntensity={2.0}
          depthWrite={false}
        />
      ) : (
        <meshPhysicalMaterial
          color="#ffffff"
          metalness={0.2}
          roughness={0.02}
          clearcoat={1}
          clearcoatRoughness={0.01}
          transparent
          opacity={0.34}
          envMapIntensity={2.6}
          depthWrite={false}
        />
      )}
    </instancedMesh>
  );
}
