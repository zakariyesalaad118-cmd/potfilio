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

export const ContactNetwork3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(
    () => !isWebGLAvailable() || prefersReducedMotion()
  );

  useEffect(() => {
    if (fallback) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 500;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 60);
    camera.position.set(0, 0, 6.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const envTex = createStudioEnvironment(renderer, scene);

    const hemi = new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 0.9);
    scene.add(hemi);
    const point = new THREE.PointLight(0x8b5cf6, 12, 16, 1.5);
    point.position.set(2, 2, 3);
    scene.add(point);

    // Signal Beacon Assembly (4-part Group)
    const beaconGroup = new THREE.Group();
    scene.add(beaconGroup);

    const globeWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.75, 2)),
      new THREE.LineBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.42 })
    );
    beaconGroup.add(globeWire);

    const innerSphere = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.1, 1),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.45,
        metalness: 0.8,
        wireframe: false,
      })
    );
    beaconGroup.add(innerSphere);

    const signalRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.025, 10, 72),
      new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.65 })
    );
    signalRing1.rotation.x = Math.PI * 0.4;
    beaconGroup.add(signalRing1);

    const signalRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.02, 10, 72),
      new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.55 })
    );
    signalRing2.rotation.y = Math.PI * 0.3;
    beaconGroup.add(signalRing2);

    const onResize = () => {
      const w = container.clientWidth || 500;
      const h = container.clientHeight || 420;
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

      beaconGroup.rotation.y += delta * 0.28;
      signalRing1.rotation.z += delta * 0.35;
      signalRing2.rotation.x -= delta * 0.3;
      beaconGroup.position.y = Math.sin(elapsed * 1.1) * 0.1;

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
      <div className="w-full h-full min-h-[300px] rounded-2xl bg-gradient-to-br from-blue-600/10 via-transparent to-purple-600/10 border border-slate-200 dark:border-slate-800" />
    );
  }

  return <div ref={mountRef} className="w-full h-full min-h-[340px]" />;
};
