import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  detectSoftwareWebGL,
  R3FDemandPacer,
  usePrefersReducedMotion,
} from '../utils-ignite/webglSupport';

interface InteractionRef {
  mouseX: number;
  mouseY: number;
  scrollProgress: number;
}

interface HeroAiArtwork3DProps {
  onContextLost?: () => void;
}

function LightBlueAtmosphereBackdrop() {
  const uniforms = useMemo(
    () => ({
      uTopSky: { value: new THREE.Color('#CEDBFC') },
      uMidSky: { value: new THREE.Color('#E3EBFE') },
      uHorizon: { value: new THREE.Color('#F7F9FF') },
      uGlow: { value: new THREE.Color('#FFFFFF') },
    }),
    [],
  );

  return (
    <mesh position={[0, 0, -6]}>
      <planeGeometry args={[32, 20]} />
      <shaderMaterial
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uTopSky;
          uniform vec3 uMidSky;
          uniform vec3 uHorizon;
          uniform vec3 uGlow;
          varying vec2 vUv;

          void main() {
            vec3 sky = mix(uHorizon, uMidSky, smoothstep(0.04, 0.50, vUv.y));
            sky = mix(sky, uTopSky, smoothstep(0.50, 1.0, vUv.y));

            // Soft luminous halo behind the AI sphere on left
            float leftHalo = smoothstep(0.55, 0.0, length((vUv - vec2(0.32, 0.45)) * vec2(1.0, 1.25)));
            sky = mix(sky, uGlow, leftHalo * 0.25);

            gl_FragColor = vec4(sky, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

/**
 * Giant interactive procedural halftone-shaded AI Intelligence Sphere
 * echoing the blue-and-white stippled massing of the visual reference.
 */
function HalftoneIntelligenceSphere({
  interactionRef,
}: {
  interactionRef: React.MutableRefObject<InteractionRef>;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const elapsedRef = useRef(0);
  const { size } = useThree();
  const isCompact = size.width < 1024;

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uPureWhite: { value: new THREE.Color('#FFFFFF') },
      uIceBlue: { value: new THREE.Color('#DDE7FE') },
      uElectricBlue: { value: new THREE.Color('#3B66F5') },
      uDeepCobalt: { value: new THREE.Color('#2346C8') },
      uLavenderTint: { value: new THREE.Color('#A7B6FA') },
    }),
    [],
  );

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    const mat = materialRef.current;
    if (!mesh || !mat) return;

    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const t = elapsedRef.current;
    mat.uniforms.uTime.value = t;
    mat.uniforms.uMouse.value.set(
      interactionRef.current.mouseX,
      interactionRef.current.mouseY,
    );

    const baseX = isCompact ? 0.0 : -1.88;
    const baseY = isCompact ? -1.45 : -0.35;
    const targetX = baseX + interactionRef.current.mouseX * 0.22;
    const targetY =
      baseY +
      interactionRef.current.mouseY * 0.14 -
      interactionRef.current.scrollProgress * 0.55;

    mesh.position.x = THREE.MathUtils.damp(mesh.position.x, targetX, 4.5, dt);
    mesh.position.y = THREE.MathUtils.damp(mesh.position.y, targetY, 4.5, dt);
    mesh.rotation.y = THREE.MathUtils.damp(
      mesh.rotation.y,
      t * 0.14 + interactionRef.current.mouseX * 0.45,
      4.0,
      dt,
    );
    mesh.rotation.x = THREE.MathUtils.damp(
      mesh.rotation.x,
      0.18 - interactionRef.current.mouseY * 0.25,
      4.0,
      dt,
    );
  });

  return (
    <mesh
      ref={meshRef}
      position={isCompact ? [0, -1.45, -0.3] : [-1.88, -0.35, -0.3]}
      scale={isCompact ? 1.55 : 2.15}
    >
      <icosahedronGeometry args={[1, isCompact ? 14 : 24]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={`
          uniform float uTime;
          uniform vec2 uMouse;
          varying vec3 vNormalDir;
          varying vec3 vWorldPos;
          varying vec3 vLocalPos;
          varying float vWave;

          void main() {
            vLocalPos = position;
            // Subtle neural intelligence surface ripples
            float rippleA = sin(position.x * 5.2 + position.y * 4.1 + uTime * 0.85);
            float rippleB = cos(position.z * 6.0 - position.y * 3.5 + uTime * 0.65);
            float mousePulse = dot(normalize(position.xy + vec2(0.0001)), uMouse) * 0.045;
            float disp = (rippleA * 0.032 + rippleB * 0.025) + mousePulse * 0.35;

            vec3 displaced = position + normal * disp;
            vWave = disp;

            vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
            vWorldPos = worldPos.xyz;
            vNormalDir = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform vec2 uMouse;
          uniform vec3 uPureWhite;
          uniform vec3 uIceBlue;
          uniform vec3 uElectricBlue;
          uniform vec3 uDeepCobalt;
          uniform vec3 uLavenderTint;
          varying vec3 vNormalDir;
          varying vec3 vWorldPos;
          varying vec3 vLocalPos;
          varying float vWave;

          float stippleDither(vec2 fragCoord) {
            vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
            return fract(magic.z * fract(dot(fragCoord, magic.xy)));
          }

          void main() {
            vec3 N = normalize(vNormalDir);
            vec3 V = normalize(cameraPosition - vWorldPos);
            // Key light from top-left like reference mountain illumination
            vec3 L = normalize(vec3(-0.72 + uMouse.x * 0.18, 0.62 + uMouse.y * 0.12, 0.48));
            float ndotl = clamp(dot(N, L) * 0.65 + 0.35, 0.0, 1.0);
            float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);

            // Screen-space + spherical halftone pattern
            vec2 gridCell = floor(gl_FragCoord.xy / 3.4);
            float dither = stippleDither(gridCell);
            float fineGrain = stippleDither(gl_FragCoord.xy);

            // Neural contour lines across sphere latitude & wave crests
            float contour = smoothstep(0.018, 0.038, abs(vWave));
            float litFactor = clamp(ndotl + vWave * 2.4 + fresnel * 0.22, 0.0, 1.0);

            float dotMask = step(mix(dither, fineGrain, 0.35), smoothstep(0.24, 0.78, litFactor));

            vec3 shadowBlue = mix(uDeepCobalt, uElectricBlue, smoothstep(0.08, 0.52, litFactor));
            shadowBlue = mix(shadowBlue, uLavenderTint, fresnel * 0.45);

            vec3 lightWhite = mix(uIceBlue, uPureWhite, 0.65 + contour * 0.35);
            vec3 col = mix(shadowBlue, lightWhite, dotMask);

            // Soft bottom atmospheric fade into horizon
            float horizonFade = smoothstep(-2.35, -0.95, vWorldPos.y);
            col = mix(vec3(0.92, 0.945, 1.0), col, horizonFade);

            gl_FragColor = vec4(col, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

/**
 * Abstract 3D Halftone Digital Ridge Wave anchoring bottom-left horizon.
 */
function DigitalHorizonWave({
  interactionRef,
}: {
  interactionRef: React.MutableRefObject<InteractionRef>;
}) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const elapsedRef = useRef(0);
  const { size } = useThree();
  const isCompact = size.width < 1024;

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uElectricBlue: { value: new THREE.Color('#4A72F7') },
      uWhiteMist: { value: new THREE.Color('#F6F9FF') },
      uHorizonBase: { value: new THREE.Color('#EEF3FF') },
    }),
    [],
  );

  useFrame((_, delta) => {
    if (!materialRef.current) return;
    elapsedRef.current += Math.min(delta, 0.05);
    materialRef.current.uniforms.uTime.value = elapsedRef.current;
    materialRef.current.uniforms.uMouse.value.set(
      interactionRef.current.mouseX,
      interactionRef.current.mouseY,
    );
  });

  return (
    <mesh position={[-0.6, -2.05, 0.55]}>
      <planeGeometry args={[18, 2.8, isCompact ? 36 : 64, isCompact ? 10 : 16]} />
      <shaderMaterial
        ref={materialRef}
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec3 pos = position;
            pos.y += sin(uv.x * 7.0 + uTime * 0.45) * 0.08;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform vec2 uMouse;
          uniform vec3 uElectricBlue;
          uniform vec3 uWhiteMist;
          uniform vec3 uHorizonBase;
          varying vec2 vUv;

          float hash21(vec2 p) {
            p = fract(p * vec2(127.1, 311.7));
            p += dot(p, p + 34.43);
            return fract(p.x * p.y);
          }

          void main() {
            float ridge = 0.42
              + sin(vUv.x * 5.4 + 0.6 + uMouse.x * 0.2) * 0.16
              + cos(vUv.x * 11.2 - uTime * 0.2) * 0.07;
            // Higher crest on the left echoing reference composition
            ridge += smoothstep(0.65, 0.05, vUv.x) * 0.28;

            if (vUv.y > ridge) discard;

            float depth = clamp((ridge - vUv.y) / max(ridge, 0.01), 0.0, 1.0);
            float dither = hash21(floor(gl_FragCoord.xy / 3.0));
            float whiteMask = step(dither, smoothstep(0.45, 0.05, depth));

            vec3 col = mix(uElectricBlue, uWhiteMist, whiteMask * 0.82);
            float bottomFade = smoothstep(0.0, 0.34, vUv.y);
            col = mix(uHorizonBase, col, bottomFade);

            float alpha = smoothstep(ridge, ridge - 0.04, vUv.y) * smoothstep(0.0, 0.2, vUv.y) * 0.92;
            gl_FragColor = vec4(col, alpha);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

/**
 * Multi-layered Blue & White Point-Cloud Orbital Formations + Floating Geometry Nodes.
 */
function PointCloudFormations({
  interactionRef,
}: {
  interactionRef: React.MutableRefObject<InteractionRef>;
}) {
  const outerPointsRef = useRef<THREE.Points>(null);
  const ringPointsRef = useRef<THREE.Points>(null);
  const torusWireRef = useRef<THREE.Mesh>(null);
  const elapsedRef = useRef(0);
  const { size } = useThree();
  const isCompact = size.width < 1024;

  const { cloudPos, cloudCol, ringPos, ringCol } = useMemo(() => {
    const cloudCount = isCompact ? 420 : 720;
    const cPos = new Float32Array(cloudCount * 3);
    const cCol = new Float32Array(cloudCount * 3);
    const white = new THREE.Color('#FFFFFF');
    const blue = new THREE.Color('#3B66F5');
    const lavender = new THREE.Color('#B4C2FD');

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < cloudCount; i++) {
      const y = 1 - (i / (cloudCount - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const s = Math.sin(i * 17.31) * 43758.5453;
      const rand = s - Math.floor(s);
      const radius = 2.42 + rand * 0.55;

      cPos[i * 3] = Math.cos(theta) * rAtY * radius;
      cPos[i * 3 + 1] = y * radius;
      cPos[i * 3 + 2] = Math.sin(theta) * rAtY * radius;

      const pick = i % 3 === 0 ? white : i % 3 === 1 ? blue : lavender;
      cCol[i * 3] = pick.r;
      cCol[i * 3 + 1] = pick.g;
      cCol[i * 3 + 2] = pick.b;
    }

    const ringCount = isCompact ? 260 : 460;
    const rPos = new Float32Array(ringCount * 3);
    const rCol = new Float32Array(ringCount * 3);
    for (let i = 0; i < ringCount; i++) {
      const angle = (i / ringCount) * Math.PI * 2;
      const s = Math.sin((i + 19) * 31.17) * 23451.91;
      const jitter = (s - Math.floor(s) - 0.5) * 0.42;
      const rad = 2.95 + jitter;
      rPos[i * 3] = Math.cos(angle) * rad;
      rPos[i * 3 + 1] = Math.sin(angle * 3) * 0.14 + jitter * 0.35;
      rPos[i * 3 + 2] = Math.sin(angle) * rad;

      const pick = i % 2 === 0 ? white : blue;
      rCol[i * 3] = pick.r;
      rCol[i * 3 + 1] = pick.g;
      rCol[i * 3 + 2] = pick.b;
    }

    return { cloudPos: cPos, cloudCol: cCol, ringPos: rPos, ringCol: rCol };
  }, [isCompact]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const t = elapsedRef.current;
    if (outerPointsRef.current) {
      outerPointsRef.current.rotation.y = THREE.MathUtils.damp(
        outerPointsRef.current.rotation.y,
        t * 0.08 + interactionRef.current.mouseX * 0.28,
        4,
        dt,
      );
      outerPointsRef.current.rotation.x = THREE.MathUtils.damp(
        outerPointsRef.current.rotation.x,
        -interactionRef.current.mouseY * 0.18,
        4,
        dt,
      );
    }
    if (ringPointsRef.current) {
      ringPointsRef.current.rotation.y = -t * 0.12 + interactionRef.current.mouseX * 0.2;
      ringPointsRef.current.rotation.z = THREE.MathUtils.damp(
        ringPointsRef.current.rotation.z,
        0.38 + interactionRef.current.mouseY * 0.12,
        4,
        dt,
      );
    }
    if (torusWireRef.current) {
      torusWireRef.current.rotation.z = -t * 0.09;
      torusWireRef.current.rotation.x = 1.18 + interactionRef.current.mouseY * 0.14;
    }
  });

  const centerPos: [number, number, number] = isCompact
    ? [0, -1.45, -0.3]
    : [-1.88, -0.35, -0.3];
  const groupScale = isCompact ? 0.72 : 1.0;

  return (
    <group position={centerPos} scale={groupScale}>
      <points ref={outerPointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[cloudPos, 3]} />
          <bufferAttribute attach="attributes-color" args={[cloudCol, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.048}
          vertexColors
          transparent
          opacity={0.88}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      <points ref={ringPointsRef} rotation={[0.45, 0, 0.38]}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[ringPos, 3]} />
          <bufferAttribute attach="attributes-color" args={[ringCol, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.056}
          vertexColors
          transparent
          opacity={0.92}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      <mesh ref={torusWireRef} rotation={[1.18, 0.2, 0]}>
        <torusGeometry args={[2.75, 0.012, 8, 96]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.45} />
      </mesh>
    </group>
  );
}

function HeroCameraRig({
  interactionRef,
}: {
  interactionRef: React.MutableRefObject<InteractionRef>;
}) {
  const { camera } = useThree();

  useFrame((_, delta) => {
    const targetX = interactionRef.current.mouseX * 0.22;
    const targetY =
      interactionRef.current.mouseY * 0.14 -
      interactionRef.current.scrollProgress * 0.35;
    const targetZ = 7.4 - interactionRef.current.scrollProgress * 0.5;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 4, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 4, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 4, delta);
    camera.lookAt(0, 0, 0);
  });

  return null;
}

export default function HeroAiArtwork3D({ onContextLost }: HeroAiArtwork3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cleanupContextListenerRef = useRef<(() => void) | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const reducedMotion = usePrefersReducedMotion();

  const interactionRef = useRef<InteractionRef>({
    mouseX: 0,
    mouseY: 0,
    scrollProgress: 0,
  });

  useEffect(() => {
    return () => {
      cleanupContextListenerRef.current?.();
    };
  }, []);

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

  useEffect(() => {
    if (reducedMotion) return;
    const onPointerMove = (e: PointerEvent) => {
      interactionRef.current.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      interactionRef.current.mouseY = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onScroll = () => {
      const h = Math.max(window.innerHeight, 600);
      interactionRef.current.scrollProgress = THREE.MathUtils.clamp(
        window.scrollY / h,
        0,
        1,
      );
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, [reducedMotion]);

  const useDemandLoop = isSoftwareGl || reducedMotion || !isVisible;

  return (
    <div ref={containerRef} className="h-full w-full">
      <Canvas
        dpr={isSoftwareGl ? 1 : [1, 1.75]}
        frameloop={useDemandLoop ? 'demand' : 'always'}
        camera={{ position: [0, 0, 7.4], fov: 42, near: 0.1, far: 40 }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
        onCreated={({ gl, scene }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          scene.background = new THREE.Color('#DCE6FD');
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
        <hemisphereLight args={['#FFFFFF', '#94AEFA', 1.3]} />
        <HeroCameraRig interactionRef={interactionRef} />
        <LightBlueAtmosphereBackdrop />
        <HalftoneIntelligenceSphere interactionRef={interactionRef} />
        <PointCloudFormations interactionRef={interactionRef} />
        <DigitalHorizonWave interactionRef={interactionRef} />
      </Canvas>
    </div>
  );
}

