import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import {
  BadgeRenderParams,
  drawBadgeBackCanvas,
  drawBadgeFrontCanvas,
  drawLanyardStrapCanvas,
} from '../utils-ignite/badgeCanvasTexture';
import {
  detectSoftwareWebGL,
  R3FDemandPacer,
  usePrefersReducedMotion,
} from '../utils-ignite/webglSupport';

interface BadgeScene3DProps {
  badgeParams: BadgeRenderParams;
  onContextLost?: () => void;
}

interface DragStateRef {
  isDragging: boolean;
  lastX: number;
  lastY: number;
  targetYaw: number;
  targetPitch: number;
  hoverTiltX: number;
  hoverTiltY: number;
  isPaused: boolean;
  isFlipped: boolean;
  resetCounter: number;
}

function createRoundedCardGeometry(
  width: number,
  height: number,
  radius: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;

  shape.moveTo(-hw + radius, -hh);
  shape.lineTo(hw - radius, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + radius);
  shape.lineTo(hw, hh - radius);
  shape.quadraticCurveTo(hw, hh, hw - radius, hh);
  shape.lineTo(-hw + radius, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - radius);
  shape.lineTo(-hw, -hh + radius);
  shape.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);

  const slotW = 0.24;
  const slotH = 0.05;
  const slotY = hh - 0.11;
  const hole = new THREE.Path();
  hole.moveTo(-slotW / 2, slotY - slotH / 2);
  hole.lineTo(slotW / 2, slotY - slotH / 2);
  hole.lineTo(slotW / 2, slotY + slotH / 2);
  hole.lineTo(-slotW / 2, slotY + slotH / 2);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

function HangingLanyardBadge({
  badgeParams,
  isSoftwareGl,
  dragRef,
}: {
  badgeParams: BadgeRenderParams;
  isSoftwareGl: boolean;
  dragRef: React.MutableRefObject<DragStateRef>;
}) {
  const pivotRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const lastResetRef = useRef(dragRef.current.resetCounter);
  const elapsedRef = useRef(0);

  const { frontCanvas, frontTexture, backTexture, lanyardCanvas, lanyardTexture } =
    useMemo(() => {
      const fCanvas = document.createElement('canvas');
      fCanvas.width = 760;
      fCanvas.height = 1180;
      const fCtx = fCanvas.getContext('2d');
      if (fCtx) {
        fCtx.fillStyle = '#FFFFFF';
        fCtx.fillRect(0, 0, 760, 1180);
      }
      const fTex = new THREE.CanvasTexture(fCanvas);
      fTex.colorSpace = THREE.SRGBColorSpace;
      fTex.generateMipmaps = false;
      fTex.minFilter = THREE.LinearFilter;

      const bCanvas = document.createElement('canvas');
      bCanvas.width = 760;
      bCanvas.height = 1180;
      const bCtx = bCanvas.getContext('2d');
      if (bCtx) {
        bCtx.fillStyle = '#111216';
        bCtx.fillRect(0, 0, 760, 1180);
      }
      const bTex = new THREE.CanvasTexture(bCanvas);
      bTex.colorSpace = THREE.SRGBColorSpace;
      bTex.generateMipmaps = false;
      bTex.minFilter = THREE.LinearFilter;

      const lCanvas = document.createElement('canvas');
      drawLanyardStrapCanvas(lCanvas);
      const lTex = new THREE.CanvasTexture(lCanvas);
      lTex.colorSpace = THREE.SRGBColorSpace;
      lTex.wrapS = THREE.RepeatWrapping;
      lTex.wrapT = THREE.RepeatWrapping;

      return {
        frontCanvas: fCanvas,
        frontTexture: fTex,
        backTexture: bTex,
        lanyardCanvas: lCanvas,
        lanyardTexture: lTex,
      };
    }, []);

  const shadowTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
      grad.addColorStop(0, 'rgba(17, 18, 22, 0.2)');
      grad.addColorStop(1, 'rgba(17, 18, 22, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    return new THREE.CanvasTexture(c);
  }, []);

  const cardGeometry = useMemo(
    () => createRoundedCardGeometry(1.58, 2.46, 0.11, 0.04),
    [],
  );

  useEffect(() => {
    let active = true;
    void drawBadgeFrontCanvas(frontCanvas, badgeParams).then(() => {
      if (active) frontTexture.needsUpdate = true;
    });
    return () => {
      active = false;
    };
  }, [badgeParams, frontCanvas, frontTexture]);

  useEffect(() => {
    let active = true;
    void drawBadgeBackCanvas(backTexture.image as HTMLCanvasElement).then(() => {
      if (active) backTexture.needsUpdate = true;
    });
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!active) return;
        drawLanyardStrapCanvas(lanyardCanvas);
        lanyardTexture.needsUpdate = true;
      });
    }
    return () => {
      active = false;
    };
  }, [backTexture, lanyardCanvas, lanyardTexture]);

  useEffect(() => {
    return () => {
      frontTexture.dispose();
      backTexture.dispose();
      lanyardTexture.dispose();
      shadowTex.dispose();
      cardGeometry.dispose();
    };
  }, [frontTexture, backTexture, lanyardTexture, shadowTex, cardGeometry]);

  useFrame((_, delta) => {
    const pivot = pivotRef.current;
    if (!pivot) return;
    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const elapsed = elapsedRef.current;
    const drag = dragRef.current;

    if (drag.resetCounter !== lastResetRef.current) {
      lastResetRef.current = drag.resetCounter;
      drag.targetYaw = 0;
      drag.targetPitch = 0;
    }

    const flipAngle = drag.isFlipped ? Math.PI : 0;
    const idleSwingZ = drag.isPaused ? 0 : Math.sin(elapsed * 1.35) * 0.032;
    const idleYawY = drag.isPaused ? 0 : Math.sin(elapsed * 0.9) * 0.14;
    const idlePitchX = drag.isPaused ? 0 : Math.cos(elapsed * 1.1) * 0.035;

    if (!drag.isDragging) {
      drag.targetPitch = THREE.MathUtils.damp(drag.targetPitch, 0, 3.5, dt);
    }

    pivot.rotation.z = THREE.MathUtils.damp(pivot.rotation.z, idleSwingZ, 7, dt);
    pivot.rotation.y = THREE.MathUtils.damp(
      pivot.rotation.y,
      flipAngle + drag.targetYaw + idleYawY + drag.hoverTiltY,
      12,
      dt,
    );
    pivot.rotation.x = THREE.MathUtils.damp(
      pivot.rotation.x,
      drag.targetPitch + idlePitchX + drag.hoverTiltX,
      12,
      dt,
    );

    if (shadowRef.current) {
      shadowRef.current.scale.set(1 + Math.abs(pivot.rotation.z) * 0.8, 1, 1);
    }
  });

  const badgeW = 1.58;
  const badgeH = 2.46;
  const badgeDepth = 0.04;

  return (
    <>
      <group ref={pivotRef} position={[0, 1.94, 0]}>
        {/* Upper woven black & electric-blue lanyard straps */}
        <mesh position={[-0.21, -0.22, 0.006]} rotation={[0, 0, 0.24]}>
          <boxGeometry args={[0.21, 1.18, 0.024]} />
          <meshStandardMaterial
            map={lanyardTexture}
            roughness={0.86}
            metalness={0.02}
            envMapIntensity={0.14}
          />
        </mesh>

        <mesh position={[0.21, -0.22, -0.006]} rotation={[0, 0, -0.24]}>
          <boxGeometry args={[0.21, 1.18, 0.024]} />
          <meshStandardMaterial
            map={lanyardTexture}
            roughness={0.86}
            metalness={0.02}
            envMapIntensity={0.14}
          />
        </mesh>

        {/* Sculpted 2-piece Electric Blue & Ink Black snap buckle */}
        <mesh position={[0, -0.82, 0]}>
          <boxGeometry args={[0.32, 0.28, 0.068]} />
          <meshStandardMaterial
            color="#3B66F5"
            roughness={0.38}
            metalness={0.12}
            envMapIntensity={0.4}
          />
        </mesh>

        <mesh position={[0, -0.82, 0]}>
          <boxGeometry args={[0.34, 0.06, 0.074]} />
          <meshStandardMaterial
            color="#111216"
            roughness={0.48}
            metalness={0.12}
            envMapIntensity={0.25}
          />
        </mesh>

        {/* Lower short strap to swivel clasp */}
        <mesh position={[0, -1.06, 0]}>
          <boxGeometry args={[0.21, 0.26, 0.025]} />
          <meshStandardMaterial
            map={lanyardTexture}
            roughness={0.86}
            metalness={0.02}
            envMapIntensity={0.14}
          />
        </mesh>

        {/* Brushed chrome swivel collar, split ring & clasp hook */}
        <mesh position={[0, -1.21, 0]}>
          <cylinderGeometry args={[0.042, 0.054, 0.12, 16]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.18} metalness={0.92} />
        </mesh>

        <mesh position={[0, -1.26, 0]}>
          <torusGeometry args={[0.052, 0.012, 10, 20]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.18} metalness={0.92} />
        </mesh>

        <mesh position={[0, -1.33, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.088, 0.015, 12, 24]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.18} metalness={0.92} />
        </mesh>

        {/* Physical beveled white ID card + Front/Back textured faces */}
        <group position={[0, -2.54, 0]}>
          <mesh
            geometry={cardGeometry}
            castShadow={!isSoftwareGl}
            receiveShadow={!isSoftwareGl}
          >
            <meshStandardMaterial
              color="#E2E8F0"
              roughness={0.42}
              metalness={0.08}
              envMapIntensity={0.25}
            />
          </mesh>

          <mesh position={[0, 0, badgeDepth / 2 + 0.016]}>
            <planeGeometry args={[badgeW - 0.02, badgeH - 0.02]} />
            <meshStandardMaterial
              map={frontTexture}
              color="#FFFFFF"
              roughness={0.78}
              metalness={0}
              envMapIntensity={0.08}
            />
          </mesh>

          <mesh position={[0, 0, -(badgeDepth / 2 + 0.016)]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[badgeW - 0.02, badgeH - 0.02]} />
            <meshStandardMaterial
              map={backTexture}
              color="#FFFFFF"
              roughness={0.78}
              metalness={0}
              envMapIntensity={0.08}
            />
          </mesh>
        </group>
      </group>

      {/* Soft contact shadow beneath the suspended badge */}
      <mesh
        ref={shadowRef}
        position={[0, -1.96, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[2.3, 0.65]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>
    </>
  );
}

export default function BadgeScene3D({ badgeParams, onContextLost }: BadgeScene3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cleanupContextListenerRef = useRef<(() => void) | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);

  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const reducedMotion = usePrefersReducedMotion();

  const dragRef = useRef<DragStateRef>({
    isDragging: false,
    lastX: 0,
    lastY: 0,
    targetYaw: 0,
    targetPitch: 0,
    hoverTiltX: 0,
    hoverTiltY: 0,
    isPaused: false,
    isFlipped: false,
    resetCounter: 0,
  });

  useEffect(() => {
    return () => {
      cleanupContextListenerRef.current?.();
    };
  }, []);

  useEffect(() => {
    dragRef.current.isPaused = isPaused || reducedMotion;
  }, [isPaused, reducedMotion]);

  useEffect(() => {
    dragRef.current.isFlipped = isFlipped;
  }, [isFlipped]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries[0]?.isIntersecting ?? true);
      },
      { rootMargin: '180px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const useDemandLoop = isSoftwareGl || reducedMotion || !isVisible;

  return (
    <div
      ref={containerRef}
      data-testid="badge-3d-stage"
      data-flipped={isFlipped ? 'true' : 'false'}
      className="relative flex w-full flex-col"
    >
      <div
        aria-label="Interactive 3D conference ID badge hanging from a Microsoft Ignite //localhost Bhopal lanyard. Drag to rotate."
        className="h-[420px] w-full cursor-grab active:cursor-grabbing sm:h-[500px]"
        style={{ touchAction: 'pan-y' }}
        onPointerDown={(e) => {
          dragRef.current.isDragging = true;
          dragRef.current.lastX = e.clientX;
          dragRef.current.lastY = e.clientY;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Pointer capture optional
          }
        }}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          dragRef.current.hoverTiltY = nx * 0.16;
          dragRef.current.hoverTiltX = ny * 0.08;

          if (!dragRef.current.isDragging) return;
          const dx = e.clientX - dragRef.current.lastX;
          const dy = e.clientY - dragRef.current.lastY;
          dragRef.current.lastX = e.clientX;
          dragRef.current.lastY = e.clientY;
          dragRef.current.targetYaw += dx * 0.012;
          dragRef.current.targetPitch = THREE.MathUtils.clamp(
            dragRef.current.targetPitch + dy * 0.008,
            -0.45,
            0.45,
          );
        }}
        onPointerUp={(e) => {
          dragRef.current.isDragging = false;
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {
            // Pointer capture optional
          }
        }}
        onPointerCancel={() => {
          dragRef.current.isDragging = false;
        }}
        onPointerLeave={() => {
          dragRef.current.isDragging = false;
          dragRef.current.hoverTiltX = 0;
          dragRef.current.hoverTiltY = 0;
        }}
      >
        <Canvas
          dpr={isSoftwareGl ? 1 : [1, 2]}
          frameloop={useDemandLoop ? 'demand' : 'always'}
          shadows={!isSoftwareGl}
          camera={{ position: [0, -0.1, 6.8], fov: 34, near: 0.1, far: 30 }}
          gl={{
            alpha: true,
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
          onCreated={({ gl, scene }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace;
            scene.background = null;
            const canvasEl = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              onContextLost?.();
            };
            canvasEl.addEventListener('webglcontextlost', handleLost);
            cleanupContextListenerRef.current = () => {
              canvasEl.removeEventListener('webglcontextlost', handleLost);
            };
          }}
        >
          <R3FDemandPacer
            active={isVisible && !reducedMotion && useDemandLoop}
            intervalMs={90}
          />

          <Environment resolution={128} frames={1}>
            <Lightformer
              form="rect"
              intensity={2.0}
              color="#FFFFFF"
              position={[0, 5, 4]}
              scale={[8, 4, 1]}
              rotation={[Math.PI / 2, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.5}
              color="#C7D6FE"
              position={[-5, 2, 2]}
              scale={[5, 5, 1]}
              rotation={[0, Math.PI / 2, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.4}
              color="#DBEAFE"
              position={[5, -1, 2]}
              scale={[5, 5, 1]}
              rotation={[0, -Math.PI / 2, 0]}
            />
          </Environment>

          <hemisphereLight args={['#F8FAFF', '#CBD5E1', 0.95]} />
          <directionalLight
            position={[4.6, 4.8, 3.4]}
            intensity={1.25}
            color="#FFFFFF"
            castShadow={!isSoftwareGl}
          />
          <directionalLight position={[-3.8, 2.2, -3.2]} intensity={0.85} color="#A7BFFA" />

          <HangingLanyardBadge
            badgeParams={badgeParams}
            isSoftwareGl={isSoftwareGl}
            dragRef={dragRef}
          />
        </Canvas>
      </div>

      {/* Crisp Pill Controls Strip */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#111216]/8 pt-3.5">
        <span className="font-mono text-[11px] font-medium text-[#111216]/65">
          Drag badge to rotate 360°
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsFlipped((prev) => !prev)}
            className="min-h-[40px] rounded-full border border-[#111216]/12 bg-white px-3.5 py-1.5 text-[11px] font-bold text-[#111216] transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5] whitespace-nowrap"
          >
            {isFlipped ? 'Show Front' : 'Flip Back'}
          </button>

          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            className="min-h-[40px] rounded-full border border-[#111216]/12 bg-white px-3.5 py-1.5 text-[11px] font-bold text-[#111216] transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5] whitespace-nowrap"
          >
            {isPaused ? 'Resume Sway' : 'Pause Sway'}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsFlipped(false);
              dragRef.current.resetCounter += 1;
            }}
            className="min-h-[40px] rounded-full bg-[#3B66F5] px-3.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-[#111216] whitespace-nowrap"
          >
            Reset View
          </button>
        </div>
      </div>
    </div>
  );
}

