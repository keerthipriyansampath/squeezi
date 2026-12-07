import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import Can from './Can';
import FloatingFruit from './FloatingFruit';
import Bubbles from './Bubbles';
import { scrollCanState } from '../hooks/useScrollProgress';

/**
 * Dynamic flavour-tinted rim light that smoothly morphs colour on flavour transitions
 * so metallic edges glow subtly with the active theme colour.
 */
function DynamicLights({ themeColor, isMobile }) {
  const rimLightRef = useRef();
  const targetColor = useRef(new THREE.Color(themeColor));

  useEffect(() => {
    targetColor.current.set(themeColor);
  }, [themeColor]);

  useFrame((_, rawDelta) => {
    if (!rimLightRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    rimLightRef.current.color.lerp(targetColor.current, Math.min(1, delta * 5));
  });

  return (
    <>
      {/* Soft global fill */}
      <hemisphereLight args={['#fffaf0', '#2b2438', isMobile ? 0.85 : 0.72]} />
      {!isMobile && <ambientLight intensity={0.28} />}

      {/* Crisp studio key light */}
      <directionalLight
        position={[4.5, 6.2, 5.4]}
        intensity={2.15}
        color="#ffffff"
      />

      {/* Soft opposite fill light to preserve label readability */}
      <directionalLight
        position={[-4.8, 1.8, 3.8]}
        intensity={0.85}
        color="#fff6e0"
      />

      {/* Flavour theme-coloured rim light carving metallic edges */}
      <directionalLight
        ref={rimLightRef}
        position={[-3.6, 2.4, -4.4]}
        intensity={3.0}
        color={themeColor}
      />

      {/* Crisp overhead studio kick for metallic lid & pull-tab highlights (desktop only; Lightformer handles mobile) */}
      {!isMobile && (
        <pointLight position={[0.4, 4.2, 1.5]} intensity={1.4} color="#ffffff" />
      )}
    </>
  );
}

/**
 * Grounded soft contact shadow tracking under the floating can.
 */
function TrackedShadow({ isMobile }) {
  const groupRef = useRef();

  useFrame(() => {
    if (!groupRef.current) return;
    const vis = scrollCanState.visibility ?? 1;
    // On mobile inside #inside, hide shadow beneath the stacked reclining can so it doesn't sit over ingredient rows
    const inMobileInside = isMobile && (scrollCanState.inIngredientsProgress || 0) > 0.25;
    const effectiveVis = inMobileInside ? 0 : vis;
    groupRef.current.visible = effectiveVis > 0.05;
    groupRef.current.position.x = scrollCanState.targetX;
    groupRef.current.position.y = scrollCanState.targetY - 1.72;
    groupRef.current.scale.setScalar(Math.max(0.0001, effectiveVis));
  });

  return (
    <group ref={groupRef} position={[0, -1.64, 0]}>
      <ContactShadows
        key={isMobile ? 'mobile-shadow' : 'desktop-shadow'}
        opacity={0.32}
        scale={4.8}
        blur={isMobile ? 1.8 : 2.6}
        far={3.6}
        resolution={isMobile ? 64 : 256}
        frames={isMobile ? 1 : Infinity}
        color="#14101C"
      />
    </group>
  );
}

/**
 * Transparent R3F 3D Scene (ACESFilmic tone mapping, capped DPR <= 1.5 on mobile / <= 2 on desktop,
 * studio softbox Environment reflections, dynamic flavour rim light,
 * slim aluminium Can, orbiting 3D FloatingFruit discs, and rising Bubbles).
 */
export default function Scene({
  activeFlavour,
  canLabelFlavourId,
  onCycleFlavour,
  reducedMotion,
}) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return (
    <Canvas
      dpr={isMobile ? [1, 1.5] : [1, 2]}
      eventSource={typeof document !== 'undefined' ? document.body : undefined}
      eventPrefix="client"
      camera={{ position: [0, 0, 6.2], fov: 34 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      style={{ background: 'transparent', pointerEvents: 'none' }}
      className="w-full h-full"
    >
      {/* Procedural Studio HDRI Environment (instant load, authentic vertical softbox reflections) */}
      <Environment resolution={isMobile ? 64 : 256} frames={1}>
        {/* Broad overhead softbox */}
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[0, 6, 1]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[8, 4, 1]}
          color="#ffffff"
        />
        {/* Tall vertical left key specular strip — gives classic photorealistic beverage can sheen */}
        <Lightformer
          form="rect"
          intensity={3.6}
          position={[-4.5, 1.2, 3.6]}
          scale={[1.6, 9, 1]}
          target={[0, 0, 0]}
          color="#ffffff"
        />
        {/* Tall vertical right soft specular strip */}
        <Lightformer
          form="rect"
          intensity={2.6}
          position={[4.6, 1.5, 3.2]}
          scale={[1.9, 8.5, 1]}
          target={[0, 0, 0]}
          color="#fff7e8"
        />
        {/* Warm rear bounce rim & floor reflection (desktop high quality) */}
        {!isMobile && (
          <>
            <Lightformer
              form="rect"
              intensity={1.8}
              position={[0, 1, -5]}
              scale={[7, 6, 1]}
              target={[0, 0, 0]}
              color="#fff6e0"
            />
            <Lightformer
              form="circle"
              intensity={0.9}
              position={[0, -5, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={8}
              color="#d8dee8"
            />
          </>
        )}
      </Environment>

      <DynamicLights themeColor={activeFlavour.bg} isMobile={isMobile} />

      <Can
        flavourId={canLabelFlavourId}
        onCycleFlavour={onCycleFlavour}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />

      <FloatingFruit
        flavourId={activeFlavour.id}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />

      <Bubbles isMobile={isMobile} reducedMotion={reducedMotion} />

      <TrackedShadow isMobile={isMobile} />
    </Canvas>
  );
}
