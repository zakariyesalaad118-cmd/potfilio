import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  afterDraw,
  createStudioEnvironment,
  detectSoftwareWebGL,
  disposeSceneResources,
  isWebGLAvailable,
  prefersReducedMotion,
} from './threeUtils';
import { Code2 } from 'lucide-react';

export const AboutCore3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(
    () => !isWebGLAvailable() || prefersReducedMotion()
  );

  useEffect(() => {
    if (fallback) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 420;
    const height = container.clientHeight || 360;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    camera.position.set(0, 0.4, 5.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const envTex = createStudioEnvironment(renderer, scene);

    const hemi = new THREE.HemisphereLight(0x60a5fa, 0x0f172a, 0.9);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
    keyLight.position.set(4, 5, 4);
    scene.add(keyLight);
    const blueGlow = new THREE.PointLight(0x3b82f6, 12, 14, 1.6);
    blueGlow.position.set(-2.5, -1.5, 2.5);
    scene.add(blueGlow);

    // 7-part Procedural Developer Cube Sculpture
    const group = new THREE.Group();
    scene.add(group);

    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.55,
      metalness: 0.72,
    });
    const alloyMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.22,
      metalness: 0.92,
    });
    const neonMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.9,
      roughness: 0.3,
      metalness: 0.4,
    });

    // Core block
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.45, 1.45), chassisMat);
    group.add(core);

    // Wireframe outer shell
    const lattice = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.95, 1.95, 1.95)),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 })
    );
    group.add(lattice);

    // 6 Metallic Face Plates + Glowing Orbit Nodes
    const faceGeo = new THREE.BoxGeometry(0.95, 0.95, 0.14);
    const offsets: Array<[number, number, number, number, number]> = [
      [0, 0, 0.78, 0, 0],
      [0, 0, -0.78, 0, Math.PI],
      [0.78, 0, 0, 0, Math.PI / 2],
      [-0.78, 0, 0, 0, -Math.PI / 2],
      [0, 0.78, 0, Math.PI / 2, 0],
      [0, -0.78, 0, -Math.PI / 2, 0],
    ];
    offsets.forEach(([x, y, z, rx, ry]) => {
      const plate = new THREE.Mesh(faceGeo, alloyMat);
      plate.position.set(x, y, z);
      plate.rotation.set(rx, ry, 0);
      group.add(plate);
    });

    const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.03, 12, 64), neonMat);
    orbitRing.rotation.x = Math.PI / 3;
    group.add(orbitRing);

    let pointerX = 0;
    let pointerY = 0;
    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    };
    container.addEventListener('pointermove', onMove, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const onLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      group.rotation.y += delta * 0.45;
      group.rotation.x = THREE.MathUtils.damp(group.rotation.x, 0.25 + pointerY * 0.35, 4, delta);
      group.rotation.z = THREE.MathUtils.damp(group.rotation.z, -pointerX * 0.25, 4, delta);
      group.position.y = Math.sin(elapsed * 1.4) * 0.1;
      lattice.rotation.y -= delta * 0.2;
      orbitRing.rotation.z += delta * 0.5;

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(renderer, tick, (id) => {
          frameId = id;
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      container.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      disposeSceneResources(scene, envTex);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [fallback]);

  if (fallback) {
    return (
      <div className="flex h-full min-h-[320px] w-full items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-blue-500/10 via-slate-900/5 to-purple-500/10">
        <div className="flex flex-col items-center gap-3 text-center p-6">
          <div className="w-16 h-16 rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-cyan-400">
            <Code2 className="w-8 h-8" />
          </div>
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Full-Stack Systems &amp; Spatial Architecture
          </p>
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-[340px] sm:h-[380px] cursor-grab active:cursor-grabbing" />;
};
