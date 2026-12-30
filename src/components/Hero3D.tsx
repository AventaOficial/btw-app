import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assetUrl, registerStage, setStageVisible, unregisterStage, webglAvailable, type StageHandle } from '../lib/btw3dEngine';
import { createHatchUniforms, makeSolidHatchMaterial } from '../lib/hatchMaterial';
import { applyRisePose, captureRestPose, listRigBones } from '../lib/humanoidRig';
import { loadPose } from '../lib/poses';

type Props = {
  progress: number;
  ascii: boolean;
  pulse: number;
  preview: number | null;
};

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export default function Hero3D({ progress, ascii, pulse, preview }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(!webglAvailable());
  const [ready, setReady] = useState(false);
  const live = useRef({ progress, ascii, pulse, preview });
  live.current = { progress, ascii, pulse, preview };

  useEffect(() => {
    const el = canvas.current;
    const wrap = host.current;
    if (!el || !wrap) return;
    if (!webglAvailable()) { setFallback(true); return; }

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 24);
    camera.position.set(3.35, 1.18, 3.05);
    camera.lookAt(0, 0.92, 0);

    const uniforms = createHatchUniforms();
    const material = makeSolidHatchMaterial(uniforms, 0xe6e6ea);
    const key = new THREE.DirectionalLight(0xffffff, 1.55);
    key.position.set(1.4, 2.2, 1.6);
    const fill = new THREE.DirectionalLight(0xbdbdc4, 0.35);
    fill.position.set(-1.6, 0.6, 0.8);
    const rim = new THREE.DirectionalLight(0xffffff, 1.35);
    rim.position.set(-0.4, 2.4, -1.8);
    scene.add(key, fill, rim, new THREE.AmbientLight(0xffffff, 0.12));

    const shadow = new THREE.Group();
    const hatchMat = new THREE.LineBasicMaterial({ color: 0xb8b8bc, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 7; i++) {
      const w = 0.42 - i * 0.035;
      const y = 0.004;
      const z = -0.08 + i * 0.028;
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-w, y, z),
        new THREE.Vector3(w, y, z + 0.01),
      ]);
      shadow.add(new THREE.Line(geo, hatchMat));
    }
    scene.add(shadow);

    let root: THREE.Object3D | null = null;
    let pulseT = -1;
    let pulseFrom = 0;
    let seenPulse = 0;
    let disposed = false;

    const loader = new GLTFLoader();
    loader.load(assetUrl('models/humanoid.glb'), gltf => {
      if (disposed) return;
      root = gltf.scene;
      root.rotation.y = -0.58;
      root.traverse(obj => {
        const mesh = obj as THREE.SkinnedMesh;
        if (mesh.isMesh) {
          mesh.visible = true;
          mesh.material = material;
          mesh.frustumCulled = false;
        }
      });
      scene.add(root);
      captureRestPose(root);
      const bones = listRigBones(root);
      if (!bones.includes('mixamorigHips') || !bones.includes('mixamorigHead')) {
        console.warn('Rig incompleto', bones);
      }
      setReady(true);
    }, undefined, () => setFallback(true));

    const stage = registerStage({
      canvas: el,
      scene,
      camera,
      kind: 'hero',
      ascii,
      update: (_dt, time) => {
        const state = live.current;
        stage!.ascii = state.ascii;
        shadow.visible = !state.ascii;
        uniforms.uTime.value = time;
        uniforms.uBoil.value = reduced ? 0 : 1;
        const mission = clamp01(state.progress / 100);
        let pose = state.preview != null ? clamp01(state.preview / 100) : mission;

        if (state.pulse !== seenPulse) {
          seenPulse = state.pulse;
          if (state.pulse > 0) {
            pulseT = time;
            pulseFrom = mission;
          }
        }
        if (pulseT >= 0) {
          const t = Math.min(1, (time - pulseT) / 3.2);
          if (reduced) pose = t < 0.5 ? 1 : pulseFrom;
          else if (t < 0.5) pose = t / 0.5;
          else pose = 1 - ((t - 0.5) / 0.5) * (1 - pulseFrom);
          const dolly = reduced ? 0 : Math.sin(Math.min(1, t) * Math.PI) * 0.28;
          camera.position.set(3.35, 1.18, 3.05 - dolly);
          uniforms.uRim.value = 0.55 + Math.sin(t * Math.PI) * 0.7;
          if (t >= 1) {
            pulseT = -1;
            camera.position.set(3.35, 1.18, 3.05);
            uniforms.uRim.value = 0.7;
          }
        } else {
          camera.position.set(3.35, 1.18, 3.05);
          uniforms.uRim.value = 0.7;
        }
        camera.lookAt(0, 0.92, 0);
        if (root) applyRisePose(root, pose, time, !reduced);
        el.dataset.pose = pose.toFixed(3);
      },
      dispose: () => {
        disposed = true;
        material.dispose();
        hatchMat.dispose();
        shadow.traverse(obj => {
          const line = obj as THREE.Line;
          if (line.geometry) line.geometry.dispose();
        });
      },
    });

    if (!stage) { setFallback(true); return; }

    const io = new IntersectionObserver(([e]) => setStageVisible(stage, e.isIntersecting), { threshold: 0.04 });
    io.observe(wrap);
    return () => {
      io.disconnect();
      unregisterStage(stage);
    };
  }, []);

  useEffect(() => {
    if (canvas.current) canvas.current.dataset.ready = ready ? '1' : '0';
  }, [ready]);

  if (fallback) return <HeroFallback progress={preview ?? progress} />;

  return (
    <div ref={host} className="hero-stage mx-auto w-[78%]" data-btw-hero="3d">
      <canvas ref={canvas} role="img" aria-label="De la caída al ascenso" className="mx-auto block h-auto w-full" style={{ aspectRatio: '300 / 460' }} />
    </div>
  );
}

function HeroFallback({ progress }: { progress: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const name = progress >= 50 ? 'ascenso' : 'caida';
    loadPose(name).then(img => {
      const ctx = c.getContext('2d');
      if (!ctx) return;
      c.width = 300; c.height = 460;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, 300, 460);
      ctx.drawImage(img, 0, 0, 300, 460);
    }).catch(() => {});
  }, [progress]);
  return <canvas ref={canvas} role="img" aria-label="De la caída al ascenso" className="mx-auto block w-[78%]" />;
}
