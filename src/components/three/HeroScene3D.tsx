import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Edges, Float, PerformanceMonitor, Sparkles } from '@react-three/drei';
import {
  afterDraw,
  createStudioEnvironment,
  detectSoftwareWebGL,
  isWebGLAvailable,
  prefersReducedMotion,
} from './threeUtils';
import { useTheme } from '../../context/ThemeContext';

// Pre-allocated math helpers at module scope (zero GC in render loop)
const _color = new THREE.Color();
const _dummy = new THREE.Object3D();
const _lookTarget = new THREE.Vector3(0, 0, 0);

interface PointerState {
  x: number;
  y: number;
}

interface HeroSceneProps {
  theme: 'dark' | 'light';
  isMobile: boolean;
  isWide: boolean;
  isSoftwareGl: boolean;
  pointerRef: React.MutableRefObject<PointerState>;
}

/**
 * Populates procedural RoomEnvironment IBL once (zero external HDR fetch/404)
 * and smoothly interpolates background + exponential fog when theme changes.
 */
function StudioEnvironmentAndTheme({
  theme,
  isSoftwareGl,
}: {
  theme: 'dark' | 'light';
  isSoftwareGl: boolean;
}) {
  const { gl, scene, camera, invalidate } = useThree();
  const envTexRef = useRef<THREE.Texture | null>(null);

  useEffect(() => {
    const envTex = createStudioEnvironment(gl, scene);
    envTexRef.current = envTex;
    if (!isSoftwareGl) {
      // Pre-warm shaders once on hardware GPUs
      gl.compile(scene, camera);
    }
    return () => {
      scene.environment = null;
      envTex.dispose();
      envTexRef.current = null;
    };
  }, [gl, scene, camera, isSoftwareGl]);

  // Software-WebGL frame pacer (when frameloop === 'demand')
  useEffect(() => {
    if (!isSoftwareGl) return;
    let active = true;
    let timerId = 0;

    const scheduleNext = () => {
      if (!active) return;
      afterDraw(
        gl,
        () => {
          if (!active) return;
          invalidate();
          scheduleNext();
        },
        (id) => {
          timerId = id;
        }
      );
    };

    invalidate();
    scheduleNext();

    return () => {
      active = false;
      window.clearTimeout(timerId);
    };
  }, [gl, invalidate, isSoftwareGl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetHex = theme === 'dark' ? 0x030712 : 0xf1f5f9;
    _color.setHex(targetHex);
    const factor = 1 - Math.exp(-6 * dt);

    if (scene.background instanceof THREE.Color) {
      scene.background.lerp(_color, factor);
    }
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.lerp(_color, factor);
    }
  });

  return (
    <>
      <color attach="background" args={[theme === 'dark' ? '#030712' : '#f1f5f9']} />
      <fogExp2 attach="fog" args={[theme === 'dark' ? '#030712' : '#f1f5f9', 0.042]} />
      <hemisphereLight args={['#38bdf8', theme === 'dark' ? '#0f172a' : '#cbd5e1', 0.85]} />
      <directionalLight position={[5, 7, 6]} intensity={1.85} color="#e0f2fe" />
      <pointLight position={[-4.2, 2.2, 3.5]} intensity={16} distance={22} decay={1.8} color="#06b6d4" />
      <pointLight position={[4.6, -2.0, 2.8]} intensity={14} distance={22} decay={1.8} color="#8b5cf6" />
    </>
  );
}

/**
 * Gentle damped mouse-follow camera with subtle idle breathing motion for touch/mobile.
 */
function MouseFollowCameraRig({
  pointerRef,
  isWide,
  isMobile,
}: {
  pointerRef: React.MutableRefObject<PointerState>;
  isWide: boolean;
  isMobile: boolean;
}) {
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.getElapsedTime();

    const swayX = Math.sin(elapsed * 0.35) * (isMobile ? 0.16 : 0.1);
    const swayY = Math.cos(elapsed * 0.28) * (isMobile ? 0.1 : 0.06);

    const followStrengthX = isMobile ? 0.32 : 0.82;
    const followStrengthY = isMobile ? 0.22 : 0.52;

    const targetCamX = pointerRef.current.x * followStrengthX + swayX;
    const targetCamY = 0.35 - pointerRef.current.y * followStrengthY + swayY;

    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, targetCamX, 3.0, dt);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, targetCamY, 3.0, dt);

    const targetLookX = isWide ? 0.55 : 0;
    _lookTarget.x = THREE.MathUtils.damp(_lookTarget.x, targetLookX, 3.2, dt);
    _lookTarget.y = THREE.MathUtils.damp(_lookTarget.y, 0.05, 3.2, dt);
    _lookTarget.z = 0;

    state.camera.lookAt(_lookTarget);
  });

  return null;
}

/**
 * Multi-part procedural focal core assembly on the right side of the hero viewport.
 */
function HeroCoreAssembly({
  isWide,
  isMobile,
  isSoftwareGl,
  theme,
}: {
  isWide: boolean;
  isMobile: boolean;
  isSoftwareGl: boolean;
  theme: 'dark' | 'light';
}) {
  const crystalRef = useRef<THREE.Mesh>(null);
  const cageRef = useRef<THREE.Mesh>(null);
  const gimbalOuterRef = useRef<THREE.Group>(null);
  const gimbalMidRef = useRef<THREE.Mesh>(null);
  const trackRingRef = useRef<THREE.Mesh>(null);
  const satRefs = useRef<Array<THREE.Mesh | null>>([]);

  // Procedural bevelled architectural fin geometry
  const finGeometry = useMemo(() => {
    const finShape = new THREE.Shape();
    finShape.moveTo(-0.14, 0);
    finShape.lineTo(0.14, 0);
    finShape.lineTo(0.08, 0.34);
    finShape.lineTo(-0.08, 0.34);
    finShape.closePath();

    const geo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: isMobile ? 1 : 2,
    });
    geo.center();
    return geo;
  }, [isMobile]);

  useEffect(() => {
    return () => finGeometry.dispose();
  }, [finGeometry]);

  const useTransmission = !isSoftwareGl && !isMobile;
  const torusSegs = isMobile ? 36 : 68;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.getElapsedTime();

    if (crystalRef.current) {
      crystalRef.current.rotation.y += dt * 0.55;
      crystalRef.current.rotation.x += dt * 0.25;
    }
    if (cageRef.current) {
      cageRef.current.rotation.y -= dt * 0.28;
      cageRef.current.rotation.z += dt * 0.16;
    }
    if (gimbalOuterRef.current) {
      gimbalOuterRef.current.rotation.z += dt * 0.3;
      gimbalOuterRef.current.rotation.y = Math.sin(elapsed * 0.4) * 0.25;
    }
    if (gimbalMidRef.current) {
      gimbalMidRef.current.rotation.x += dt * 0.4;
    }
    if (trackRingRef.current) {
      trackRingRef.current.rotation.z -= dt * 0.22;
    }

    satRefs.current.forEach((sat, idx) => {
      if (!sat) return;
      const angle = elapsed * (0.85 + idx * 0.22) + idx * ((Math.PI * 2) / 3);
      const radius = 2.38;
      sat.position.set(
        Math.cos(angle) * radius,
        Math.sin(angle * 0.8) * 0.72,
        Math.sin(angle) * radius
      );
      sat.rotation.x += dt * 1.4;
      sat.rotation.y += dt * 1.1;
    });
  });

  const posX = isWide ? 2.5 : 0;
  const posY = isMobile ? 0.55 : 0.1;
  const groupScale = isMobile ? 0.74 : 1;

  return (
    <Float speed={1.5} rotationIntensity={0.18} floatIntensity={0.35} floatingRange={[-0.12, 0.12]}>
      <group position={[posX, posY, 0]} scale={groupScale}>
        {/* 1. Inner Faceted Crystal Core */}
        <mesh ref={crystalRef}>
          <octahedronGeometry args={[0.95, 0]} />
          <meshPhysicalMaterial
            color="#1d4ed8"
            emissive="#0ea5e9"
            emissiveIntensity={0.45}
            roughness={0.14}
            metalness={0.18}
            transmission={useTransmission ? 0.82 : 0}
            transparent
            opacity={useTransmission ? 1 : 0.88}
            ior={1.65}
            thickness={1.2}
            clearcoat={1.0}
          />
          <Edges threshold={15} color="#7dd3fc" />
        </mesh>

        {/* 2. Energy Wireframe Cage */}
        <mesh ref={cageRef}>
          <icosahedronGeometry args={[1.38, isMobile ? 0 : 1]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          <Edges threshold={1} color="#38bdf8" />
        </mesh>

        {/* 3. Brushed Titanium Primary Gimbal Ring + 4 Architectural Fins */}
        <group ref={gimbalOuterRef} rotation={[Math.PI * 0.35, 0, 0]}>
          <mesh>
            <torusGeometry args={[2.05, 0.065, isMobile ? 10 : 16, torusSegs]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.26} metalness={0.92} />
          </mesh>
          {[0, 1, 2, 3].map((idx) => {
            const angle = (idx * Math.PI) / 2;
            return (
              <mesh
                key={idx}
                geometry={finGeometry}
                position={[Math.cos(angle) * 2.05, Math.sin(angle) * 2.05, 0]}
                rotation={[0, 0, angle - Math.PI / 2]}
              >
                <meshStandardMaterial
                  color={idx % 2 === 0 ? '#94a3b8' : theme === 'dark' ? '#0f172a' : '#334155'}
                  roughness={idx % 2 === 0 ? 0.28 : 0.65}
                  metalness={idx % 2 === 0 ? 0.9 : 0.35}
                />
              </mesh>
            );
          })}
        </group>

        {/* 4. Secondary Equatorial Carbon Ring */}
        <mesh ref={gimbalMidRef} rotation={[0, Math.PI * 0.25, 0]}>
          <torusGeometry args={[1.72, 0.045, isMobile ? 10 : 14, torusSegs - 8]} />
          <meshStandardMaterial
            color={theme === 'dark' ? '#0f172a' : '#334155'}
            roughness={0.68}
            metalness={0.35}
          />
        </mesh>

        {/* 5. Precision Glowing Track Ring */}
        <mesh ref={trackRingRef} rotation={[-Math.PI * 0.28, 0, 0]}>
          <torusGeometry args={[2.38, 0.018, 8, torusSegs + 8]} />
          <meshStandardMaterial
            color="#06b6d4"
            emissive="#06b6d4"
            emissiveIntensity={0.85}
            roughness={0.35}
            metalness={0.4}
          />
        </mesh>

        {/* 6. Orbiting Data Satellites */}
        {[0, 1, 2].map((idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              satRefs.current[idx] = el;
            }}
          >
            <boxGeometry args={[0.18, 0.18, 0.18]} />
            <meshStandardMaterial
              color={idx === 1 ? '#8b5cf6' : '#06b6d4'}
              emissive={idx === 1 ? '#7c3aed' : '#06b6d4'}
              emissiveIntensity={0.85}
              roughness={0.35}
              metalness={0.45}
            />
          </mesh>
        ))}
      </group>
    </Float>
  );
}

type PrimitiveShape = 'octahedron' | 'box' | 'torus' | 'icosahedron' | 'tetrahedron' | 'torusKnot' | 'dodecahedron';

interface FloatingPrimitiveConfig {
  id: string;
  shape: PrimitiveShape;
  position: [number, number, number];
  scale: number;
  speed: number;
  floatIntensity: number;
  rotationIntensity: number;
  metallic: boolean;
  accentColor: string;
  edgeColor?: string;
  mobileVisible: boolean;
}

const FLOATING_PRIMITIVES: FloatingPrimitiveConfig[] = [
  {
    id: 'prim-octa-1',
    shape: 'octahedron',
    position: [-4.2, 2.15, -1.8],
    scale: 0.36,
    speed: 1.6,
    floatIntensity: 0.7,
    rotationIntensity: 0.65,
    metallic: true,
    accentColor: '#94a3b8',
    edgeColor: '#38bdf8',
    mobileVisible: true,
  },
  {
    id: 'prim-box-1',
    shape: 'box',
    position: [-2.6, -2.05, -1.3],
    scale: 0.34,
    speed: 1.3,
    floatIntensity: 0.6,
    rotationIntensity: 0.7,
    metallic: false,
    accentColor: '#1e293b',
    edgeColor: '#3b82f6',
    mobileVisible: true,
  },
  {
    id: 'prim-knot-1',
    shape: 'torusKnot',
    position: [5.1, 2.35, -2.6],
    scale: 0.24,
    speed: 1.2,
    floatIntensity: 0.55,
    rotationIntensity: 0.5,
    metallic: true,
    accentColor: '#38bdf8',
    mobileVisible: false,
  },
  {
    id: 'prim-tetra-1',
    shape: 'tetrahedron',
    position: [0.35, 2.55, -2.9],
    scale: 0.34,
    speed: 1.9,
    floatIntensity: 0.75,
    rotationIntensity: 0.8,
    metallic: false,
    accentColor: '#334155',
    edgeColor: '#8b5cf6',
    mobileVisible: true,
  },
  {
    id: 'prim-torus-1',
    shape: 'torus',
    position: [4.75, -2.3, -1.6],
    scale: 0.36,
    speed: 1.4,
    floatIntensity: 0.6,
    rotationIntensity: 0.55,
    metallic: true,
    accentColor: '#94a3b8',
    mobileVisible: true,
  },
  {
    id: 'prim-icosa-1',
    shape: 'icosahedron',
    position: [-4.95, -0.25, -3.1],
    scale: 0.34,
    speed: 1.5,
    floatIntensity: 0.65,
    rotationIntensity: 0.6,
    metallic: true,
    accentColor: '#0ea5e9',
    edgeColor: '#bae6fd',
    mobileVisible: false,
  },
  {
    id: 'prim-dodeca-1',
    shape: 'dodecahedron',
    position: [0.95, -2.35, -2.2],
    scale: 0.3,
    speed: 1.7,
    floatIntensity: 0.55,
    rotationIntensity: 0.65,
    metallic: false,
    accentColor: '#4f46e5',
    edgeColor: '#a78bfa',
    mobileVisible: true,
  },
];

/**
 * Floating geometric primitives wrapped in @react-three/drei <Float>.
 * Automatically trims peripheral shapes & lowers subdivision detail on mobile viewports.
 */
function FloatingPrimitivesField({ isMobile, theme }: { isMobile: boolean; theme: 'dark' | 'light' }) {
  const items = useMemo(
    () => (isMobile ? FLOATING_PRIMITIVES.filter((p) => p.mobileVisible) : FLOATING_PRIMITIVES),
    [isMobile]
  );

  return (
    <group>
      {items.map((item) => {
        const baseColor =
          !item.metallic && theme === 'light' && item.accentColor === '#1e293b'
            ? '#64748b'
            : item.accentColor;

        return (
          <Float
            key={item.id}
            position={item.position}
            speed={item.speed}
            rotationIntensity={item.rotationIntensity}
            floatIntensity={item.floatIntensity}
          >
            <mesh scale={isMobile ? item.scale * 0.85 : item.scale}>
              {item.shape === 'octahedron' && <octahedronGeometry args={[1, 0]} />}
              {item.shape === 'box' && <boxGeometry args={[1.15, 1.15, 1.15]} />}
              {item.shape === 'tetrahedron' && <tetrahedronGeometry args={[1, 0]} />}
              {item.shape === 'icosahedron' && <icosahedronGeometry args={[1, 0]} />}
              {item.shape === 'dodecahedron' && <dodecahedronGeometry args={[1, 0]} />}
              {item.shape === 'torus' && (
                <torusGeometry args={[0.85, 0.28, isMobile ? 8 : 12, isMobile ? 20 : 32]} />
              )}
              {item.shape === 'torusKnot' && (
                <torusKnotGeometry args={[0.75, 0.24, isMobile ? 36 : 64, isMobile ? 8 : 12]} />
              )}

              <meshStandardMaterial
                color={baseColor}
                roughness={item.metallic ? 0.22 : 0.55}
                metalness={item.metallic ? 0.88 : 0.28}
              />
              {item.edgeColor && <Edges threshold={15} color={item.edgeColor} />}
            </mesh>
          </Float>
        );
      })}
    </group>
  );
}

/**
 * Instanced particle field (1 draw call) scaled down for mobile GPUs.
 */
function InstancedStarfield({ isMobile }: { isMobile: boolean }) {
  const count = isMobile ? 65 : 180;
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * (isMobile ? 12 : 18);
      const y = (Math.random() - 0.5) * 11;
      const z = -1.5 - Math.random() * 9.5;
      const scale = 0.65 + Math.random() * 1.1;

      _dummy.position.set(x, y, z);
      _dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);

      const paletteHex = i % 3 === 0 ? 0x38bdf8 : i % 3 === 1 ? 0x8b5cf6 : 0x3b82f6;
      _color.setHex(paletteHex);
      mesh.setColorAt(i, _color);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [count, isMobile]);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.y += Math.min(delta, 0.05) * 0.015;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <octahedronGeometry args={[0.036, 0]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.78} />
    </instancedMesh>
  );
}

function HeroCanvasScene({
  theme,
  isMobile,
  isWide,
  isSoftwareGl,
  pointerRef,
}: HeroSceneProps) {
  return (
    <>
      <StudioEnvironmentAndTheme theme={theme} isSoftwareGl={isSoftwareGl} />
      <MouseFollowCameraRig pointerRef={pointerRef} isWide={isWide} isMobile={isMobile} />
      <HeroCoreAssembly
        isWide={isWide}
        isMobile={isMobile}
        isSoftwareGl={isSoftwareGl}
        theme={theme}
      />
      <FloatingPrimitivesField isMobile={isMobile} theme={theme} />
      <InstancedStarfield isMobile={isMobile} />
      <Sparkles
        count={isMobile ? 18 : 42}
        scale={isMobile ? [8, 6, 4] : [13, 7, 5]}
        size={isMobile ? 1.5 : 1.9}
        speed={0.22}
        opacity={theme === 'dark' ? 0.48 : 0.28}
        color={theme === 'dark' ? '#38bdf8' : '#2563eb'}
      />
    </>
  );
}

export const HeroScene3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<PointerState>({ x: 0, y: 0 });
  const { theme } = useTheme();

  const [isSoftwareGl] = useState(() => detectSoftwareWebGL());
  const [fallbackMode, setFallbackMode] = useState(
    () => !isWebGLAvailable() || prefersReducedMotion()
  );
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [isWide, setIsWide] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [inView, setInView] = useState(true);
  const [dpr, setDpr] = useState(() => {
    if (typeof window === 'undefined') return 1;
    if (isSoftwareGl) return 1;
    const mobile = window.innerWidth < 768;
    return Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.75);
  });

  // Track responsive viewport breakpoints
  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      const mobile = w < 768;
      setIsMobile(mobile);
      setIsWide(w >= 1024);
      if (!isSoftwareGl) {
        setDpr(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.75));
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isSoftwareGl]);

  // Pause continuous rendering when hero scrolls out of viewport (saves mobile GPU & battery)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) {
          setInView(entries[0].isIntersecting);
        }
      },
      { threshold: 0.02 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Gentle mouse-follow tracking (skips touch events so mobile scrolling stays smooth)
  useEffect(() => {
    if (fallbackMode) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pointerRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };

    const handlePointerLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, [fallbackMode]);

  if (fallbackMode) {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden bg-gradient-to-br from-slate-100 via-blue-50 to-indigo-100 dark:from-[#030712] dark:via-[#071330] dark:to-[#0d0a2c]"
      >
        <div className="absolute -right-24 top-1/4 h-96 w-96 rounded-full border border-cyan-500/20 bg-cyan-500/10 blur-3xl" />
        <div className="absolute left-1/4 bottom-1/4 h-80 w-80 rounded-full border border-violet-500/20 bg-violet-500/10 blur-3xl" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    >
      <Canvas
        dpr={dpr}
        frameloop={isSoftwareGl ? 'demand' : inView ? 'always' : 'demand'}
        camera={{ fov: isMobile ? 52 : 46, near: 0.1, far: 100, position: [0, 0.35, 9.2] }}
        gl={{
          antialias: !isSoftwareGl && !isMobile,
          powerPreference: 'high-performance',
          alpha: false,
          stencil: false,
          depth: true,
        }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.15;
          gl.domElement.addEventListener(
            'webglcontextlost',
            (e) => {
              e.preventDefault();
              setFallbackMode(true);
            },
            { once: true }
          );
        }}
      >
        {!isSoftwareGl && (
          <PerformanceMonitor
            onDecline={() => setDpr(1)}
            onIncline={() =>
              setDpr(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75))
            }
          />
        )}
        <HeroCanvasScene
          theme={theme}
          isMobile={isMobile}
          isWide={isWide}
          isSoftwareGl={isSoftwareGl}
          pointerRef={pointerRef}
        />
      </Canvas>
    </div>
  );
};
