import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Skill } from '../../types/hub';
import {
  afterDraw,
  createStudioEnvironment,
  detectSoftwareWebGL,
  disposeSceneResources,
  isWebGLAvailable,
  prefersReducedMotion,
} from './threeUtils';

interface SkillsShowcase3DProps {
  skills: Skill[];
  selectedSkillId: string;
  onSelectSkill: (skill: Skill) => void;
}

function makeSkillLabelTexture(label: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#091124';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const shortLabel = label.length > 12 ? label.split(' ')[0] : label;
  ctx.fillText(shortLabel, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const SkillsShowcase3D: React.FC<SkillsShowcase3DProps> = ({
  skills,
  selectedSkillId,
  onSelectSkill,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef(selectedSkillId);
  selectedRef.current = selectedSkillId;
  const onSelectRef = useRef(onSelectSkill);
  onSelectRef.current = onSelectSkill;

  const [fallback, setFallback] = useState(
    () => !isWebGLAvailable() || prefersReducedMotion()
  );

  useEffect(() => {
    if (fallback || skills.length === 0) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 60);
    camera.position.set(0, 1.5, 8.2);
    camera.lookAt(0, 0, 0);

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
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const hemi = new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 0.9);
    scene.add(hemi);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.6);
    dirLight.position.set(4, 6, 5);
    scene.add(dirLight);

    // Central Hub Ring
    const hubGroup = new THREE.Group();
    scene.add(hubGroup);

    const centerMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.72, 1),
      new THREE.MeshStandardMaterial({
        color: 0x1e3a8a,
        emissive: 0x2563eb,
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.85,
      })
    );
    hubGroup.add(centerMesh);

    const orbitTrack = new THREE.Mesh(
      new THREE.TorusGeometry(2.85, 0.02, 10, 96),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 })
    );
    orbitTrack.rotation.x = Math.PI / 2;
    scene.add(orbitTrack);

    // Skill Orbital Nodes (multi-part: frame + textured badge disc + indicator ring)
    const nodes: Array<{
      group: THREE.Group;
      hitMesh: THREE.Mesh;
      skill: Skill;
      ring: THREE.Mesh;
      baseAngle: number;
    }> = [];
    const hitMeshes: THREE.Mesh[] = [];

    skills.forEach((skill, idx) => {
      const nodeGroup = new THREE.Group();
      const baseAngle = (idx / skills.length) * Math.PI * 2;
      const radius = 2.85;
      nodeGroup.position.set(
        Math.cos(baseAngle) * radius,
        Math.sin(idx * 1.4) * 0.45,
        Math.sin(baseAngle) * radius
      );

      const tex = makeSkillLabelTexture(skill.name, skill.color);
      tex.anisotropy = maxAniso;

      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.14, 24),
        [
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(skill.color),
            roughness: 0.35,
            metalness: 0.8,
          }),
          new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.15 }),
          new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.15 }),
        ]
      );
      disc.rotation.x = Math.PI / 2;
      nodeGroup.add(disc);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.58, 0.028, 10, 36),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(skill.color),
          emissive: new THREE.Color(skill.color),
          emissiveIntensity: 0.7,
          roughness: 0.3,
          metalness: 0.5,
        })
      );
      nodeGroup.add(ring);

      const hitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 12, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.userData.skill = skill;
      nodeGroup.add(hitMesh);
      hitMeshes.push(hitMesh);

      scene.add(nodeGroup);
      nodes.push({ group: nodeGroup, hitMesh, skill, ring, baseAngle });
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let hoveredId = '';

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    let lastMove = 0;
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMove < 40) return;
      lastMove = now;
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const hitSkill = hits[0].object.userData.skill as Skill;
        hoveredId = hitSkill.id;
        renderer.domElement.style.cursor = 'pointer';
      } else {
        hoveredId = '';
        renderer.domElement.style.cursor = 'default';
      }
    };

    const onClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const hitSkill = hits[0].object.userData.skill as Skill;
        onSelectRef.current(hitSkill);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);

    const onResize = () => {
      const w = container.clientWidth || 640;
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

      centerMesh.rotation.y += delta * 0.45;
      centerMesh.rotation.x += delta * 0.2;

      nodes.forEach((node, idx) => {
        const angle = node.baseAngle + elapsed * 0.22;
        const radius = 2.85;
        node.group.position.x = Math.cos(angle) * radius;
        node.group.position.z = Math.sin(angle) * radius;
        node.group.position.y = Math.sin(elapsed * 1.1 + idx) * 0.35;
        node.group.lookAt(camera.position);

        const isSelected = node.skill.id === selectedRef.current;
        const isHovered = node.skill.id === hoveredId;
        const targetScale = isSelected ? 1.32 : isHovered ? 1.18 : 1.0;
        const nextScale = THREE.MathUtils.damp(node.group.scale.x, targetScale, 8, delta);
        node.group.scale.setScalar(nextScale);
        node.ring.rotation.z += delta * (isSelected ? 1.8 : 0.6);
      });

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
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      disposeSceneResources(scene, envTex);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [fallback, skills]);

  if (fallback) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-3 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/60">
        {skills.map((skill) => (
          <button
            key={skill.id}
            type="button"
            onClick={() => onSelectSkill(skill)}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
              selectedSkillId === skill.id
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300'
                : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {skill.name}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="relative w-full h-[380px] sm:h-[430px] rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-slate-950/90 overflow-hidden">
      <div ref={mountRef} className="w-full h-full" />
      <p className="pointer-events-none absolute bottom-3 left-4 text-xs text-slate-400">
        Click any orbiting technology node to inspect stack proficiency
      </p>
    </div>
  );
};
