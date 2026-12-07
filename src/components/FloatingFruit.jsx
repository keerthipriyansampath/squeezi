import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getFruitSliceTexture } from './CanLabel';
import { mousePointerRef } from '../hooks/useMouseParallax';
import { scrollCanState } from '../hooks/useScrollProgress';

// Uniform world-space cartoon outline thickness for all floating fruit slices (~56% of previous border)
export const FRUIT_OUTLINE_WIDTH = 0.022;

const SLICE_CONFIGS = [
  {
    pos: [-1.72, 0.62, -0.45],
    rot: [0.55, 0.35, -0.3],
    radius: 0.42,
    thickness: 0.095,
    orbitSpeed: 0.48,
    phase: 0.2,
    parallax: -0.34,
  },
  {
    pos: [1.66, -0.22, 0.42],
    rot: [0.32, -0.45, 0.24],
    radius: 0.46,
    thickness: 0.105,
    orbitSpeed: 0.38,
    phase: 1.7,
    parallax: 0.42,
  },
  {
    pos: [1.56, 0.56, -0.68],
    rot: [0.68, -0.25, -0.42],
    radius: 0.36,
    thickness: 0.085,
    orbitSpeed: 0.55,
    phase: 3.1,
    parallax: -0.26,
  },
  {
    pos: [-1.58, -0.28, 0.3],
    rot: [0.42, 0.52, 0.38],
    radius: 0.34,
    thickness: 0.08,
    orbitSpeed: 0.44,
    phase: 4.5,
    parallax: 0.3,
  },
  {
    pos: [0.92, 0.84, -0.95],
    rot: [0.75, 0.18, -0.18],
    radius: 0.30,
    thickness: 0.075,
    orbitSpeed: 0.52,
    phase: 5.4,
    parallax: -0.22,
  },
];

const RIND_COLORS = {
  mango: '#F26B14',
  'watermelon-mint': '#1B8A43',
  'orange-zing': '#FF5A00',
  'lime-kick': '#2B991C',
};

/**
 * Builds a closed, smooth-beveled Minkowski-offset hull around a cylinder of (radius, thickness)
 * so rendering with THREE.BackSide produces a uniform cartoon outline of exact width `outlineWidth`
 * across every slice size and viewing angle (face-on, tilted, or edge-on) with zero corner gaps.
 */
function createFruitOutlineGeometry(radius, thickness, outlineWidth, segments) {
  const halfH = thickness / 2;
  const bevelSteps = 6;
  const pts = [];

  // Bottom cap centre (bottom-to-top profile yields outward-facing normals for LatheGeometry)
  pts.push(new THREE.Vector2(0, -halfH - outlineWidth));

  // Bottom quarter-circle bevel: bottom cap edge -> outer side wall
  for (let i = 0; i <= bevelSteps; i++) {
    const a = (i / bevelSteps) * (Math.PI / 2);
    pts.push(
      new THREE.Vector2(
        radius + outlineWidth * Math.sin(a),
        -halfH - outlineWidth * Math.cos(a)
      )
    );
  }

  // Top quarter-circle bevel: outer side wall -> top cap edge
  for (let i = 0; i <= bevelSteps; i++) {
    const a = (i / bevelSteps) * (Math.PI / 2);
    pts.push(
      new THREE.Vector2(
        radius + outlineWidth * Math.cos(a),
        halfH + outlineWidth * Math.sin(a)
      )
    );
  }

  // Top cap centre (closes manifold cleanly)
  pts.push(new THREE.Vector2(0, halfH + outlineWidth));

  return new THREE.LatheGeometry(pts, segments);
}

function FruitDisc({ config, texture, rindColor, outlineMat, reducedMotion, segments }) {
  const ref = useRef();
  const popScaleRef = useRef(0.65);

  useEffect(() => {
    // Subtle pop-in bounce whenever the flavour texture switches
    popScaleRef.current = reducedMotion ? 1 : 0.62;
  }, [texture, reducedMotion]);

  const outlineGeometry = useMemo(
    () =>
      createFruitOutlineGeometry(
        config.radius,
        config.thickness,
        FRUIT_OUTLINE_WIDTH,
        segments
      ),
    [config.radius, config.thickness, segments]
  );

  useEffect(() => {
    return () => {
      outlineGeometry.dispose();
    };
  }, [outlineGeometry]);

  const materials = useMemo(() => {
    // Warm self-lit matte rind side wall so tilted rims stay vibrant rind colour (never grey or muddy dark)
    const rimMat = new THREE.MeshStandardMaterial({
      color: rindColor,
      emissive: rindColor,
      emissiveIntensity: 0.28,
      roughness: 0.55,
      metalness: 0.0,
    });
    const capMat = new THREE.MeshPhysicalMaterial({
      map: texture,
      roughness: 0.32,
      metalness: 0.02,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2,
    });
    // CylinderGeometry material groups: [0] side rim, [1] top cap, [2] bottom cap
    return [rimMat, capMat, capMat];
  }, [texture, rindColor]);

  useEffect(() => {
    return () => {
      materials[0].dispose();
      materials[1].dispose();
    };
  }, [materials]);

  useFrame((state, rawDelta) => {
    if (!ref.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();

    const mx = reducedMotion ? 0 : mousePointerRef.targetX;
    const my = reducedMotion ? 0 : mousePointerRef.targetY;
    const inRange = scrollCanState.inRangeProgress || 0;
    const inInside = scrollCanState.inIngredientsProgress || 0;
    const vis = (scrollCanState.visibility ?? 1) * (scrollCanState.fruitVisibility ?? 1);
    const focusedColumn = Math.max(inRange, inInside);

    const driftX = reducedMotion
      ? 0
      : Math.cos(t * config.orbitSpeed + config.phase) * (0.14 - focusedColumn * 0.04);
    const driftY = reducedMotion
      ? 0
      : Math.sin(t * config.orbitSpeed * 1.15 + config.phase) * (0.16 - focusedColumn * 0.04);

    // Keep approved Hero wide framing (focusedColumn = 0), tighten around right-docked can in
    // Flavour Panels (inRange = 1), and tighten around left-docked reclining can in What's in the Can
    // (inInside = 1) so fruit NEVER overlaps text in either section!
    const followX = THREE.MathUtils.lerp(0.72, 1.0, focusedColumn);
    const spreadX = THREE.MathUtils.lerp(1.0, 0.48, focusedColumn);
    const spreadY = THREE.MathUtils.lerp(1.0, 0.88, focusedColumn);
    const parallaxScale = THREE.MathUtils.lerp(1.0, 0.45, focusedColumn);

    let targetX =
      config.pos[0] * spreadX +
      scrollCanState.targetX * followX +
      driftX +
      mx * config.parallax * parallaxScale;
    let targetY =
      config.pos[1] * spreadY +
      scrollCanState.targetY * 0.65 +
      driftY -
      my * config.parallax * 0.8 * parallaxScale;

    let targetZ = config.pos[2];

    if (inRange > 0.2 && scrollCanState.targetX > 1.2) {
      // Right-column safety rail in Flavour Panels
      targetX = Math.max(targetX, 1.18);
      targetY = Math.max(targetY, -0.78);
    } else if (inInside > 0.2 && scrollCanState.targetX < -1.0) {
      // Left-column safety rail in What's in the Can:
      // Keep discs inside viewport (x >= -2.42), strictly left of ingredient text (x <= -0.92),
      // and behind the reclining can plane (z <= -0.68) so discs NEVER clip the can rim!
      targetX = THREE.MathUtils.clamp(targetX, -2.42, -0.92);
      targetY = THREE.MathUtils.clamp(targetY, -0.95, 0.85);
      targetZ = Math.min(targetZ, -0.68) - Math.abs(config.phase) * 0.05;
    }

    const lerpRate = reducedMotion ? 0.25 : 1 - Math.exp(-6 * delta);
    ref.current.position.x = THREE.MathUtils.lerp(ref.current.position.x, targetX, lerpRate);
    ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, targetY, lerpRate);
    ref.current.position.z = THREE.MathUtils.lerp(ref.current.position.z, targetZ, lerpRate);

    if (!reducedMotion) {
      ref.current.rotation.x =
        Math.PI / 2 + config.rot[0] + Math.sin(t * 0.6 + config.phase) * 0.18 + my * 0.2;
      ref.current.rotation.y =
        config.rot[1] + Math.cos(t * 0.45 + config.phase) * 0.22 + mx * 0.25;
      ref.current.rotation.z = config.rot[2] + t * 0.24 * (config.phase > 2.5 ? -1 : 1);
    } else {
      ref.current.rotation.set(Math.PI / 2 + config.rot[0], config.rot[1], config.rot[2]);
    }

    const desiredScale = THREE.MathUtils.lerp(1.0, 0.8, focusedColumn) * vis;
    popScaleRef.current = THREE.MathUtils.lerp(popScaleRef.current, desiredScale, Math.min(1, delta * 9));
    ref.current.scale.setScalar(Math.max(0.0001, popScaleRef.current));
    ref.current.visible = popScaleRef.current > 0.015;
  });

  return (
    <group ref={ref} position={config.pos}>
      <mesh material={materials} castShadow>
        <cylinderGeometry
          args={[config.radius, config.radius, config.thickness, segments, 1, false]}
        />
      </mesh>
      <mesh geometry={outlineGeometry} material={outlineMat} />
    </group>
  );
}

/**
 * 3D floating fruit discs with solid rinds & segmented high-res textures orbiting
 * around the slim can with depth parallax.
 */
export default function FloatingFruit({
  flavourId,
  isMobile = false,
  reducedMotion = false,
}) {
  const { gl } = useThree();
  const maxAnisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  const texture = useMemo(
    () => getFruitSliceTexture(flavourId, maxAnisotropy),
    [flavourId, maxAnisotropy]
  );
  const outlineMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#14101C',
        side: THREE.BackSide,
        toneMapped: false,
      }),
    []
  );
  useEffect(() => {
    return () => {
      outlineMat.dispose();
    };
  }, [outlineMat]);
  const rindColor = RIND_COLORS[flavourId] || RIND_COLORS.mango;

  const activeConfigs = isMobile ? SLICE_CONFIGS.slice(0, 3) : SLICE_CONFIGS;
  const segments = isMobile ? 24 : 40;

  return (
    <group>
      {activeConfigs.map((cfg, idx) => (
        <FruitDisc
          key={idx}
          config={cfg}
          texture={texture}
          rindColor={rindColor}
          outlineMat={outlineMat}
          reducedMotion={reducedMotion}
          segments={segments}
        />
      ))}
    </group>
  );
}
