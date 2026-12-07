import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Float, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import {
  getBrushedRoughnessMap,
  getCanLabelTexture,
  prewarmCanLabels,
} from './CanLabel';
import { canSpinRef } from '../context/FlavourContext';
import { scrollCanState } from '../hooks/useScrollProgress';
import { mousePointerRef } from '../hooks/useMouseParallax';

/**
 * Optional external GLB loader used automatically if /public/models/can.glb exists.
 */
function GltfCanModel({ labelTexture, roughnessMap, onClick, onPointerOver, onPointerOut }) {
  const { scene } = useGLTF('/models/can.glb');
  const cloned = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((child) => {
      if (!child.isMesh) return;
      const name = (child.name || '').toLowerCase();
      if (name.includes('label') || name.includes('body')) {
        child.material = new THREE.MeshPhysicalMaterial({
          map: labelTexture,
          metalness: 0.6,
          roughness: 0.35,
          roughnessMap,
          clearcoat: 0.6,
          clearcoatRoughness: 0.2,
          envMapIntensity: 1.15,
        });
      } else {
        child.material = new THREE.MeshPhysicalMaterial({
          color: '#eef2f6',
          metalness: 1,
          roughness: 0.25,
          roughnessMap,
          clearcoat: 0.3,
          clearcoatRoughness: 0.2,
          envMapIntensity: 1.2,
        });
      }
    });
    return copy;
  }, [scene, labelTexture, roughnessMap]);

  return (
    <primitive
      object={cloned}
      onClick={onClick}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    />
  );
}

/**
 * Procedural 330 ml slim aluminium can built with THREE.LatheGeometry (64+ segments),
 * tapered neck, rounded shoulder, rolled top rim, concave domed bottom, separate recessed
 * top lid mesh, pull-tab, and stamped opening-scoring detail.
 */
export function ProceduralSlimCan({
  labelTexture,
  roughnessMap,
  segments = 72,
  isMobile = false,
  onClick,
  onPointerOver,
  onPointerOut,
}) {
  const {
    topNeckGeo,
    bottomBaseGeo,
    lidPlateGeo,
    scoreRingGeo,
    pullTabGeo,
    labelGeo,
  } = useMemo(() => {
    const detailCurveSegments = isMobile ? 12 : 28;
    const tabCurveSegments = isMobile ? 12 : 24;
    const detailBevelSegments = isMobile ? 1 : 2;
    const tabBevelSegments = isMobile ? 1 : 3;

    // 1. Top tapered neck, rounded shoulder & thin rolled rim (smooth profile curve)
    const topProfile = [
      new THREE.Vector2(0.562, 1.175),
      new THREE.Vector2(0.561, 1.205),
      new THREE.Vector2(0.554, 1.238),
      new THREE.Vector2(0.540, 1.272),
      new THREE.Vector2(0.518, 1.304),
      new THREE.Vector2(0.494, 1.334),
      new THREE.Vector2(0.476, 1.362),
      new THREE.Vector2(0.471, 1.384),
      // Thin rolled aluminum top chime/rim
      new THREE.Vector2(0.484, 1.402),
      new THREE.Vector2(0.489, 1.418),
      new THREE.Vector2(0.480, 1.430),
      new THREE.Vector2(0.464, 1.428),
      new THREE.Vector2(0.454, 1.412),
      new THREE.Vector2(0.450, 1.382),
    ];
    const tGeo = new THREE.LatheGeometry(topProfile, segments);
    tGeo.computeVertexNormals();

    // 2. Concave bottom dome + standing chime rim + tapered lower heel
    const bottomProfile = [
      new THREE.Vector2(0.0005, -1.320),
      new THREE.Vector2(0.140, -1.326),
      new THREE.Vector2(0.265, -1.345),
      new THREE.Vector2(0.365, -1.382),
      new THREE.Vector2(0.415, -1.408),
      new THREE.Vector2(0.440, -1.412),
      new THREE.Vector2(0.460, -1.400),
      new THREE.Vector2(0.492, -1.348),
      new THREE.Vector2(0.532, -1.275),
      new THREE.Vector2(0.556, -1.222),
      new THREE.Vector2(0.562, -1.185),
    ];
    const bGeo = new THREE.LatheGeometry(bottomProfile, segments);
    bGeo.computeVertexNormals();

    // 3. Separate recessed top lid mesh (slight bead step near outer edge)
    const lidProfile = [
      new THREE.Vector2(0.0005, 1.385),
      new THREE.Vector2(0.385, 1.385),
      new THREE.Vector2(0.410, 1.376),
      new THREE.Vector2(0.432, 1.376),
      new THREE.Vector2(0.452, 1.388),
    ];
    const lGeo = new THREE.LatheGeometry(lidProfile, segments);
    lGeo.computeVertexNormals();

    // 4. Stamped teardrop opening-scoring detail on lid
    const scoreShape = new THREE.Shape();
    scoreShape.absellipse(0, 0.16, 0.145, 0.175, 0, Math.PI * 2, false, 0);
    const scoreHole = new THREE.Path();
    scoreHole.absellipse(0, 0.16, 0.128, 0.158, 0, Math.PI * 2, true, 0);
    scoreShape.holes.push(scoreHole);
    const sGeo = new THREE.ExtrudeGeometry(scoreShape, {
      depth: 0.006,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: detailBevelSegments,
      curveSegments: detailCurveSegments,
    });
    sGeo.rotateX(-Math.PI / 2);

    // 5. Realistic aluminum pull-tab with finger hole
    const tabShape = new THREE.Shape();
    tabShape.absarc(0, -0.15, 0.105, Math.PI, Math.PI * 2, false);
    tabShape.lineTo(0.095, 0.11);
    tabShape.absarc(0, 0.11, 0.095, 0, Math.PI, false);
    tabShape.closePath();

    const fingerHole = new THREE.Path();
    fingerHole.absarc(0, -0.145, 0.056, 0, Math.PI * 2, true);
    tabShape.holes.push(fingerHole);

    const rivetHole = new THREE.Path();
    rivetHole.absarc(0, 0.08, 0.042, 0, Math.PI * 2, true);
    tabShape.holes.push(rivetHole);

    const pGeo = new THREE.ExtrudeGeometry(tabShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: tabBevelSegments,
      curveSegments: tabCurveSegments,
    });
    pGeo.rotateX(-Math.PI / 2);

    // 6. Smooth open-ended cylinder for glossy printed aluminium label body
    const cGeo = new THREE.CylinderGeometry(0.563, 0.563, 2.37, segments, 1, true);
    cGeo.computeVertexNormals();

    return {
      topNeckGeo: tGeo,
      bottomBaseGeo: bGeo,
      lidPlateGeo: lGeo,
      scoreRingGeo: sGeo,
      pullTabGeo: pGeo,
      labelGeo: cGeo,
    };
  }, [segments, isMobile]);

  useEffect(() => {
    return () => {
      topNeckGeo.dispose();
      bottomBaseGeo.dispose();
      lidPlateGeo.dispose();
      scoreRingGeo.dispose();
      pullTabGeo.dispose();
      labelGeo.dispose();
    };
  }, [topNeckGeo, bottomBaseGeo, lidPlateGeo, scoreRingGeo, pullTabGeo, labelGeo]);

  return (
    <group
      onClick={onClick}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    >
      {/* Glossy printed aluminium label sleeve — rotated PI so u=0.5 faces dead-forward (+Z) */}
      <mesh geometry={labelGeo} rotation={[0, Math.PI, 0]} castShadow={!isMobile} receiveShadow={!isMobile}>
        {isMobile ? (
          <meshStandardMaterial
            map={labelTexture}
            metalness={0.55}
            roughness={0.3}
            roughnessMap={roughnessMap}
            envMapIntensity={1.2}
          />
        ) : (
          <meshPhysicalMaterial
            map={labelTexture}
            metalness={0.6}
            roughness={0.35}
            roughnessMap={roughnessMap}
            clearcoat={0.6}
            clearcoatRoughness={0.2}
            envMapIntensity={1.15}
          />
        )}
      </mesh>

      {/* Bare brushed aluminium neck, rounded shoulder & rolled rim */}
      <mesh geometry={topNeckGeo} castShadow={!isMobile} receiveShadow={!isMobile}>
        {isMobile ? (
          <meshStandardMaterial
            color="#edf1f6"
            metalness={0.95}
            roughness={0.26}
            roughnessMap={roughnessMap}
            envMapIntensity={1.2}
          />
        ) : (
          <meshPhysicalMaterial
            color="#edf1f6"
            metalness={1}
            roughness={0.25}
            roughnessMap={roughnessMap}
            clearcoat={0.3}
            clearcoatRoughness={0.18}
            envMapIntensity={1.2}
          />
        )}
      </mesh>

      {/* Bare brushed aluminium concave bottom & lower heel */}
      <mesh geometry={bottomBaseGeo} castShadow={!isMobile} receiveShadow={!isMobile}>
        {isMobile ? (
          <meshStandardMaterial
            color="#e4eaf2"
            metalness={0.95}
            roughness={0.26}
            roughnessMap={roughnessMap}
            envMapIntensity={1.2}
          />
        ) : (
          <meshPhysicalMaterial
            color="#e4eaf2"
            metalness={1}
            roughness={0.25}
            roughnessMap={roughnessMap}
            clearcoat={0.3}
            clearcoatRoughness={0.2}
            envMapIntensity={1.2}
          />
        )}
      </mesh>

      {/* Separate recessed top lid mesh */}
      <mesh geometry={lidPlateGeo} receiveShadow={!isMobile}>
        {isMobile ? (
          <meshStandardMaterial
            color="#e8edf3"
            metalness={0.95}
            roughness={0.28}
            roughnessMap={roughnessMap}
            envMapIntensity={1.2}
          />
        ) : (
          <meshPhysicalMaterial
            color="#e8edf3"
            metalness={1}
            roughness={0.26}
            roughnessMap={roughnessMap}
            clearcoat={0.3}
            clearcoatRoughness={0.2}
            envMapIntensity={1.2}
          />
        )}
      </mesh>

      {/* Stamped opening-scoring detail on top lid */}
      <mesh geometry={scoreRingGeo} position={[0, 1.385, 0]}>
        {isMobile ? (
          <meshStandardMaterial
            color="#cfd7e2"
            metalness={0.95}
            roughness={0.32}
            envMapIntensity={1.1}
          />
        ) : (
          <meshPhysicalMaterial
            color="#cfd7e2"
            metalness={1}
            roughness={0.3}
            clearcoat={0.25}
            envMapIntensity={1.1}
          />
        )}
      </mesh>

      {/* Aluminum pull-tab + central rivet pin */}
      <mesh geometry={pullTabGeo} position={[0, 1.39, -0.02]}>
        {isMobile ? (
          <meshStandardMaterial
            color="#f2f5f9"
            metalness={0.95}
            roughness={0.24}
            roughnessMap={roughnessMap}
            envMapIntensity={1.25}
          />
        ) : (
          <meshPhysicalMaterial
            color="#f2f5f9"
            metalness={1}
            roughness={0.22}
            roughnessMap={roughnessMap}
            clearcoat={0.35}
            clearcoatRoughness={0.15}
            envMapIntensity={1.25}
          />
        )}
      </mesh>
      <mesh position={[0, 1.398, -0.02]}>
        <cylinderGeometry args={[0.036, 0.04, 0.024, isMobile ? 12 : 24]} />
        {isMobile ? (
          <meshStandardMaterial
            color="#dce3ec"
            metalness={0.95}
            roughness={0.26}
            envMapIntensity={1.2}
          />
        ) : (
          <meshPhysicalMaterial
            color="#dce3ec"
            metalness={1}
            roughness={0.24}
            clearcoat={0.3}
            envMapIntensity={1.2}
          />
        )}
      </mesh>
    </group>
  );
}

/**
 * Interactive 3D SQUEEZI slim can controller with:
 * - optional /models/can.glb loading (falls back to 72-segment procedural LatheGeometry)
 * - idle <Float> & gentle rotation
 * - cursor-tracking tilt with smooth lerp damping
 * - GSAP ScrollTrigger scroll sync (rotation, tilt, scale, position)
 * - fast 360° spin on flavour change + tap-to-cycle flavour
 */
export default function Can({
  flavourId,
  onCycleFlavour,
  isMobile = false,
  reducedMotion = false,
}) {
  const { gl, viewport } = useThree();
  const groupRef = useRef();
  const idleSpinRef = useRef(0);
  const [hasExternalGlb, setHasExternalGlb] = useState(false);

  const maxAnisotropy = useMemo(
    () => Math.min(isMobile ? 4 : 16, gl.capabilities.getMaxAnisotropy()),
    [gl, isMobile]
  );

  // Check once whether a real GLB binary exists at /public/models/can.glb
  useEffect(() => {
    let cancelled = false;
    fetch('/models/can.glb', { method: 'HEAD' })
      .then((res) => {
        const contentType = res.headers.get('content-type') || '';
        const isValidBinary =
          res.ok && !contentType.includes('text/html') && !contentType.includes('text/plain');
        if (!cancelled && isValidBinary) {
          setHasExternalGlb(true);
        }
      })
      .catch(() => {
        // No external GLB provided — cleanly use procedural LatheGeometry can
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Pre-warm all 4 flavour textures so mid-spin swaps never drop a frame
  useEffect(() => {
    prewarmCanLabels(maxAnisotropy);
  }, [maxAnisotropy]);

  const labelTexture = useMemo(
    () => getCanLabelTexture(flavourId, maxAnisotropy),
    [flavourId, maxAnisotropy]
  );

  const roughnessMap = useMemo(() => getBrushedRoughnessMap(), []);

  // Smooth damped state
  const current = useRef({
    x: 0,
    y: 0.08,
    z: 0,
    rotX: 0.06,
    rotY: 0,
    rotZ: -0.15,
    scale: isMobile ? 0.8 : 1.02,
  });

  useFrame((state, rawDelta) => {
    if (!groupRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();
    const lerpFactor = reducedMotion ? 0.25 : 1 - Math.exp(-7.5 * delta);

    // Responsive scale relative to viewport width & visibility handoff
    const vpWidthScale = THREE.MathUtils.clamp(viewport.width / 7.8, 0.72, 1.1);
    const vis = scrollCanState.visibility ?? 1;
    const desiredScale = scrollCanState.targetScale * vpWidthScale * vis;

    // Mouse / touch / scroll tilt (smooth damped)
    const mx = reducedMotion ? 0 : mousePointerRef.targetX;
    const my = reducedMotion ? 0 : mousePointerRef.targetY;

    const inRange = scrollCanState.inRangeProgress;
    const inInside = scrollCanState.inIngredientsProgress || 0;

    // Gentle idle floating motion on mobile so the can feels buoyant & alive even before touch/scroll
    let mobileFloatX = 0;
    let mobileFloatY = 0;
    let mobileTiltX = 0;
    let mobileTiltZ = 0;
    if (isMobile && !reducedMotion) {
      const insideDamp = THREE.MathUtils.lerp(1, 0.58, inInside);
      mobileFloatY = Math.sin(t * 1.55) * 0.088 * insideDamp;
      mobileFloatX = Math.cos(t * 0.9) * 0.032 * insideDamp;
      mobileTiltX = Math.sin(t * 1.15 + 0.4) * 0.065 * insideDamp;
      mobileTiltZ = Math.cos(t * 1.05) * 0.055 * insideDamp;
    }

    // Gentle idle spin in Hero/Showcase; inside Flavour Panels & Ingredients settle cleanly toward
    // front-facing (2π multiple) so every flavour label stays proudly readable while mid-spin 360°
    // swaps deliver the dramatic rotation!
    if (!reducedMotion) {
      if (inRange < 0.5 && inInside < 0.5) {
        idleSpinRef.current += delta * (isMobile ? 0.34 : 0.22);
      } else if (Math.abs(canSpinRef.remainingSpin) < 0.05) {
        const nearestFront = Math.round(idleSpinRef.current / (Math.PI * 2)) * (Math.PI * 2);
        idleSpinRef.current = THREE.MathUtils.lerp(
          idleSpinRef.current,
          nearestFront + Math.sin(t * 0.85) * 0.14,
          Math.min(1, delta * 3.2)
        );
      }
    }

    if (Math.abs(canSpinRef.remainingSpin) > 0.002) {
      const step = canSpinRef.remainingSpin * Math.min(1, delta * canSpinRef.spinSpeed);
      idleSpinRef.current += step;
      canSpinRef.remainingSpin -= step;
    }

    const cur = current.current;
    cur.x = THREE.MathUtils.lerp(cur.x, scrollCanState.targetX + mx * 0.14 + mobileFloatX, lerpFactor);
    cur.y = THREE.MathUtils.lerp(cur.y, scrollCanState.targetY - my * 0.09 + mobileFloatY, lerpFactor);
    cur.z = THREE.MathUtils.lerp(cur.z, scrollCanState.targetZ, lerpFactor);
    cur.rotX = THREE.MathUtils.lerp(cur.rotX, scrollCanState.targetRotX + my * 0.2 + mobileTiltX, lerpFactor);
    cur.rotY = THREE.MathUtils.lerp(
      cur.rotY,
      scrollCanState.targetRotY + mx * 0.3,
      lerpFactor
    );
    cur.rotZ = THREE.MathUtils.lerp(cur.rotZ, scrollCanState.targetRotZ - mx * 0.09 + mobileTiltZ, lerpFactor);
    cur.scale = THREE.MathUtils.lerp(cur.scale, desiredScale, lerpFactor);

    groupRef.current.position.set(cur.x, cur.y, cur.z);
    groupRef.current.rotation.set(cur.rotX, cur.rotY + idleSpinRef.current, cur.rotZ);
    groupRef.current.scale.setScalar(Math.max(0.0001, cur.scale));
    groupRef.current.visible = cur.scale > 0.015;
  });

  const handleClick = (e) => {
    // Ignore canvas raycast hits when user clicked an interactive DOM control above/below
    if (e.nativeEvent?.target?.closest?.('button, a, input, [role="tab"], [role="radio"]')) {
      return;
    }
    e.stopPropagation();
    onCycleFlavour?.();
  };

  const handleOver = (e) => {
    if (e.pointerType === 'touch') return;
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
  };

  const handleOut = () => {
    document.body.style.cursor = '';
  };

  const segments = isMobile ? 36 : 72;

  return (
    <group ref={groupRef}>
      <Float
        speed={reducedMotion ? 0 : 1.8}
        rotationIntensity={reducedMotion ? 0 : 0.16}
        floatIntensity={reducedMotion ? 0 : 0.38}
        floatingRange={[-0.08, 0.08]}
      >
        {hasExternalGlb ? (
          <GltfCanModel
            labelTexture={labelTexture}
            roughnessMap={roughnessMap}
            onClick={handleClick}
            onPointerOver={handleOver}
            onPointerOut={handleOut}
          />
        ) : (
          <ProceduralSlimCan
            labelTexture={labelTexture}
            roughnessMap={roughnessMap}
            segments={segments}
            isMobile={isMobile}
            onClick={handleClick}
            onPointerOver={handleOver}
            onPointerOut={handleOut}
          />
        )}
      </Float>
    </group>
  );
}
