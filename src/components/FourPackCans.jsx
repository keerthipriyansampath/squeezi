import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { FLAVOURS } from '../config/theme';
import { ProceduralSlimCan } from './Can';
import {
  createBrushedRoughnessTexture,
  createCanLabelTexture,
} from './CanLabel';

// Exact ProceduralSlimCan geometry constants (all 4 cans share identical scale = 1.0)
const CAN_RADIUS = 0.563;
const CAN_DIAMETER = CAN_RADIUS * 2; // 1.126
const CAN_TOP_LOCAL = 1.43;
const CAN_BOTTOM_LOCAL = -1.412;
const CAN_HEIGHT = CAN_TOP_LOCAL - CAN_BOTTOM_LOCAL; // 2.842

// Tightly packed row: gap ≈ 5% of can width (0.0563 units)
const CAN_GAP = CAN_DIAMETER * 0.05;
const SLOT_PITCH = CAN_DIAMETER + CAN_GAP; // 1.1823
const SLOT_X = [
  -1.5 * SLOT_PITCH,
  -0.5 * SLOT_PITCH,
  0.5 * SLOT_PITCH,
  1.5 * SLOT_PITCH,
];

// Orthographic frustum width leaves ~6.5% clean inner margin inside tray on both left & right
const WORLD_WIDTH = 5.36;
// Resting Y places can bottom at -1.772 (just inside canvas bottom -1.825 for 536/365 aspect)
const BASE_Y = -0.36;
// Motion amplitudes relative to CAN_HEIGHT
const HOP_HEIGHT = CAN_HEIGHT * 0.15; // 0.426
const HOVER_LIFT = CAN_HEIGHT * 0.1; // 0.284
const FLOAT_AMP = 0.026; // subtle identical float for all 4 cans
const REORDER_DURATION = 0.5; // seconds

// Tiny natural static tilt per flavour (strictly within ±1.5 degrees = ±0.026 rad, zero size diff)
const TINY_TILTS_RAD = {
  mango: (-1.1 * Math.PI) / 180,
  'watermelon-mint': (0.9 * Math.PI) / 180,
  'orange-zing': (-0.8 * Math.PI) / 180,
  'lime-kick': (1.2 * Math.PI) / 180,
};

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Drop-in ease with a subtle natural bounce on landing
 */
function easeOutBounceSubtle(t) {
  if (t >= 1) return 1;
  if (t <= 0) return 0;
  // Smooth fast drop (0..0.72) followed by one gentle damped bounce (0.72..1.0)
  if (t < 0.72) {
    const p = t / 0.72;
    return p * p;
  }
  const b = (t - 0.72) / 0.28;
  return 1 - Math.sin(b * Math.PI) * 0.055;
}

function TraySlimCan({
  flavour,
  slotIndex,
  initialSlotIndex,
  inView,
  reducedMotion,
  isMobile,
  labelTexture,
  roughnessMap,
  onSelect,
  onReportGroup,
}) {
  const groupRef = useRef();
  const [hovered, setHovered] = useState(false);

  const targetX = SLOT_X[slotIndex] ?? 0;

  // Entrance drop-in animation state (staggered 0.1s apart)
  const entranceRef = useRef({
    started: false,
    elapsed: 0,
    delay: initialSlotIndex * 0.1,
    duration: 0.68,
    done: reducedMotion,
  });

  // Smooth 0.5s horizontal slide + 0.15 can-height hop reorder state
  const moveRef = useRef({
    fromX: targetX,
    toX: targetX,
    elapsed: REORDER_DURATION,
    active: false,
    isMovingToLead: false,
  });

  const hoverOffsetRef = useRef(0);

  // Detect slot changes and start 0.5s slide + hop animation
  useEffect(() => {
    const mv = moveRef.current;
    if (mv.toX !== targetX) {
      const currentX = groupRef.current ? groupRef.current.position.x : mv.toX;
      mv.fromX = currentX;
      mv.toX = targetX;
      mv.elapsed = reducedMotion ? REORDER_DURATION : 0;
      mv.active = !reducedMotion;
      mv.isMovingToLead = slotIndex === 0;
    }
  }, [targetX, slotIndex, reducedMotion]);

  useEffect(() => {
    if (groupRef.current) {
      onReportGroup?.(flavour.id, groupRef.current);
    }
    return () => onReportGroup?.(flavour.id, null);
  }, [flavour.id, onReportGroup]);

  useFrame((state, rawDelta) => {
    const g = groupRef.current;
    if (!g) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();

    // 1. Staggered drop-in entrance when scrolled into view
    let dropOffset = 0;
    const ent = entranceRef.current;
    if (reducedMotion) {
      ent.done = true;
      dropOffset = 0;
    } else if (!inView && !ent.started) {
      dropOffset = 3.8;
    } else {
      ent.started = true;
      if (!ent.done) {
        ent.elapsed += delta;
        const localT = (ent.elapsed - ent.delay) / ent.duration;
        if (localT <= 0) {
          dropOffset = 3.8;
        } else if (localT >= 1) {
          ent.done = true;
          dropOffset = 0;
        } else {
          dropOffset = (1 - easeOutBounceSubtle(localT)) * 3.8;
        }
      }
    }

    // 2. Smooth 0.5s horizontal reorder + 0.15 can-height parabolic hop
    const mv = moveRef.current;
    let curX = mv.toX;
    let hopOffset = 0;
    let zDepth = 0;

    if (mv.active) {
      mv.elapsed += delta;
      const p = Math.min(1, mv.elapsed / REORDER_DURATION);
      const eased = easeInOutCubic(p);
      curX = THREE.MathUtils.lerp(mv.fromX, mv.toX, eased);
      hopOffset = Math.sin(p * Math.PI) * HOP_HEIGHT;
      // Tiny Z separation ONLY while sliding past siblings (zero size change in OrthographicCamera)
      zDepth = mv.isMovingToLead ? 0.12 : -0.04;
      if (p >= 1) {
        mv.active = false;
        curX = mv.toX;
        hopOffset = 0;
        zDepth = 0;
      }
    }

    // 3. Smooth hover lift (0.1 can-heights, zero scaling)
    const targetHover = hovered && ent.done ? HOVER_LIFT : 0;
    const hoverLerp = reducedMotion ? 0.45 : 1 - Math.exp(-12 * delta);
    hoverOffsetRef.current = THREE.MathUtils.lerp(
      hoverOffsetRef.current,
      targetHover,
      hoverLerp
    );

    // 4. Slow, gentle idle floating motion (slightly livelier on mobile so tray feels alive)
    const floatAmp = isMobile ? 0.042 : FLOAT_AMP;
    const idleFloat =
      reducedMotion || !ent.done
        ? 0
        : Math.sin(t * 1.45 + initialSlotIndex * 0.9) * floatAmp;

    // Exact uniform scale = 1.0, identical baseline BASE_Y, identical Z = 0 when settled
    g.position.set(
      curX,
      BASE_Y + dropOffset + hopOffset + hoverOffsetRef.current + idleFloat,
      zDepth
    );
    g.rotation.set(0, 0, TINY_TILTS_RAD[flavour.id] ?? 0);
    g.scale.setScalar(1);
  });

  return (
    <group ref={groupRef} position={[targetX, reducedMotion ? BASE_Y : BASE_Y + 3.8, 0]}>
      <ProceduralSlimCan
        labelTexture={labelTexture}
        roughnessMap={roughnessMap}
        segments={isMobile ? 32 : 64}
        isMobile={isMobile}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(flavour.id);
        }}
        onPointerOver={(e) => {
          if (e.pointerType === 'touch') return;
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = '';
        }}
      />
    </group>
  );
}

function OrthographicTrayStage({
  orderedIds,
  onSelectFlavour,
  inView,
  reducedMotion,
  isMobile,
}) {
  const { gl, camera, size } = useThree();
  const maxAniso = Math.min(isMobile ? 4 : 16, gl.capabilities.getMaxAnisotropy());
  const canGroupsRef = useRef({});
  const lastMetricsAtRef = useRef(0);
  const tmpTop = useMemo(() => new THREE.Vector3(), []);
  const tmpBot = useMemo(() => new THREE.Vector3(), []);
  const tmpLeft = useMemo(() => new THREE.Vector3(), []);
  const tmpRight = useMemo(() => new THREE.Vector3(), []);

  // Lock orthographic zoom strictly to canvas width so all 4 cans fit inside the tray identically
  // across 1440px, 768px, and 390px with ZERO perspective distortion.
  useEffect(() => {
    camera.zoom = size.width / WORLD_WIDTH;
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  // Context-local Three.js CanvasTextures wrapping the cached 2D label canvases
  const { textures, roughnessMap } = useMemo(() => {
    const map = {};
    FLAVOURS.forEach((f) => {
      map[f.id] = createCanLabelTexture(f.id, maxAniso);
    });
    return {
      textures: map,
      roughnessMap: createBrushedRoughnessTexture(),
    };
  }, [maxAniso]);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((tex) => tex.dispose());
      roughnessMap.dispose();
    };
  }, [textures, roughnessMap]);

  const registerGroup = useMemo(
    () => (id, group) => {
      if (group) canGroupsRef.current[id] = group;
      else delete canGroupsRef.current[id];
    },
    []
  );

  // Project each can's exact 3D top/bottom/left/right into viewport pixels for QA verification
  // (throttled on mobile to avoid 60fps forced layout reflows)
  useFrame((state) => {
    if (typeof window === 'undefined') return;
    if (isMobile) {
      const now = state.clock.getElapsedTime();
      if (now - lastMetricsAtRef.current < 0.5) return;
      lastMetricsAtRef.current = now;
    }
    const canvasEl = gl.domElement;
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const metrics = {};

    FLAVOURS.forEach((f) => {
      const g = canGroupsRef.current[f.id];
      if (!g) return;
      g.updateMatrixWorld();

      tmpTop.set(0, CAN_TOP_LOCAL, 0).applyMatrix4(g.matrixWorld).project(camera);
      tmpBot.set(0, CAN_BOTTOM_LOCAL, 0).applyMatrix4(g.matrixWorld).project(camera);
      tmpLeft.set(-CAN_RADIUS, 0, 0).applyMatrix4(g.matrixWorld).project(camera);
      tmpRight.set(CAN_RADIUS, 0, 0).applyMatrix4(g.matrixWorld).project(camera);

      const topPx = rect.top + ((1 - tmpTop.y) * 0.5) * rect.height;
      const bottomPx = rect.top + ((1 - tmpBot.y) * 0.5) * rect.height;
      const leftPx = rect.left + ((tmpLeft.x + 1) * 0.5) * rect.width;
      const rightPx = rect.left + ((tmpRight.x + 1) * 0.5) * rect.width;

      metrics[f.id] = {
        slot: orderedIds.indexOf(f.id),
        left: Number(leftPx.toFixed(2)),
        right: Number(rightPx.toFixed(2)),
        top: Number(topPx.toFixed(2)),
        bottom: Number(bottomPx.toFixed(2)),
        width: Number((rightPx - leftPx).toFixed(2)),
        height: Number((bottomPx - topPx).toFixed(2)),
      };
    });

    window.__squeeziFourPackMetrics = metrics;
    const host = canvasEl.closest('[data-fourpack-stage]');
    if (host) {
      host.setAttribute('data-can-metrics', JSON.stringify(metrics));
    }
  });

  return (
    <>
      <Environment resolution={isMobile ? 64 : 256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[0, 6, 2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 4, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="rect"
          intensity={3.2}
          position={[-5, 1.5, 4]}
          scale={[2.0, 9, 1]}
          target={[0, 0, 0]}
          color="#ffffff"
        />
        <Lightformer
          form="rect"
          intensity={2.5}
          position={[5, 1.5, 4]}
          scale={[2.2, 8.5, 1]}
          target={[0, 0, 0]}
          color="#fff6e0"
        />
        {!isMobile && (
          <Lightformer
            form="rect"
            intensity={1.5}
            position={[0, 1, -5]}
            scale={[9, 6, 1]}
            target={[0, 0, 0]}
            color="#ff99c2"
          />
        )}
      </Environment>

      <hemisphereLight args={['#fffaf0', '#2b2438', 0.72]} />
      <directionalLight position={[4.5, 6.2, 5.4]} intensity={2.1} color="#ffffff" />
      <directionalLight position={[-4.8, 2.0, 3.8]} intensity={0.85} color="#fff6e0" />
      <directionalLight position={[-3.2, 2.4, -4.2]} intensity={2.2} color="#FF6FA8" />

      {FLAVOURS.map((flavour, initialIdx) => {
        const slotIndex = orderedIds.indexOf(flavour.id);
        return (
          <TraySlimCan
            key={flavour.id}
            flavour={flavour}
            slotIndex={slotIndex}
            initialSlotIndex={initialIdx}
            inView={inView}
            reducedMotion={reducedMotion}
            isMobile={isMobile}
            labelTexture={textures[flavour.id]}
            roughnessMap={roughnessMap}
            onSelect={onSelectFlavour}
            onReportGroup={registerGroup}
          />
        );
      })}
    </>
  );
}

/**
 * Orthographic 4-can 3D lineup where all 4 cans share identical scale, baseline,
 * and camera distance. Selecting a chip or clicking a can reorders that flavour
 * into slot 1 (leftmost) via a 0.5s slide + 0.15 can-height hop.
 */
export default function FourPackCans({
  orderedIds,
  onSelectFlavour,
  inView,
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
      orthographic
      dpr={isMobile ? [1, 1.5] : [1, 2]}
      camera={{ position: [0, 0, 10], zoom: 100, near: 0.1, far: 50 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      style={{ background: 'transparent', touchAction: 'pan-y' }}
      className="w-full h-full"
    >
      <OrthographicTrayStage
        orderedIds={orderedIds}
        onSelectFlavour={onSelectFlavour}
        inView={inView}
        reducedMotion={reducedMotion}
        isMobile={isMobile}
      />
    </Canvas>
  );
}
