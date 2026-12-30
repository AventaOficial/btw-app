import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { registerStage, setStageVisible, unregisterStage, webglAvailable } from '../lib/btw3dEngine';
import { createAthlete, makeGroundScribbles } from '../lib/athleteBody';
import { createInkUniforms, makeInkScribbleMaterial } from '../lib/inkScribbleMaterial';
import { applyRisePose, captureRestPose, listRigBones } from '../lib/humanoidRig';
import { loadPose } from '../lib/poses';

type Props = {
  progress: number;
  ascii: boolean;
  pulse: number;
  preview: number | null;
};

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const CAM = { x: 0.0, y: 0.9, z: 4.12 };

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
    camera.position.set(CAM.x, CAM.y, CAM.z);
    camera.lookAt(-0.02, 0.88, 0);

    const uniforms = createInkUniforms();
    const material = makeInkScribbleMaterial(uniforms);
    const key = new THREE.DirectionalLight(0xffffff, 1.7);
    key.position.set(1.8, 2.4, 0.6);
    const fill = new THREE.DirectionalLight(0xffffff, 0.42);
    fill.position.set(-1.7, 0.8, 1.5);
    const rim = new THREE.DirectionalLight(0xffffff, 1.15);
    rim.position.set(0.4, 1.8, -1.9);
    scene.add(key, fill, rim, new THREE.AmbientLight(0xffffff, 0.08));

    const shadow = makeGroundScribbles();
    scene.add(shadow);

    let root: THREE.Object3D | null = null;
    let pulseT = -1;
    let pulseFrom = 0;
    let seenPulse = 0;

    try {
      root = createAthlete(material);
      scene.add(root);
      captureRestPose(root);
      const bones = listRigBones(root);
      if (!bones.includes('hips') || !bones.includes('head')) {
        console.warn('Rig incompleto', bones);
      }
      setReady(true);
    } catch (err) {
      console.warn('No se pudo esculpir el atleta', err);
      setFallback(true);
    }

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
        const groundMat = shadow.userData.groundMat as THREE.ShaderMaterial | undefined;
        if (groundMat) groundMat.uniforms.uTime.value = time;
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
          camera.position.set(CAM.x, CAM.y, CAM.z - dolly);
          uniforms.uRim.value = 0.55 + Math.sin(t * Math.PI) * 0.7;
          if (t >= 1) {
            pulseT = -1;
            camera.position.set(CAM.x, CAM.y, CAM.z);
            uniforms.uRim.value = 0.78;
          }
        } else {
          camera.position.set(CAM.x, CAM.y, CAM.z);
          uniforms.uRim.value = 0.78;
        }
        camera.lookAt(-0.02, 0.88, 0);
        if (root) applyRisePose(root, pose, time, !reduced);
        el.dataset.pose = pose.toFixed(3);
      },
      dispose: () => {
        material.dispose();
        const mats = shadow.userData.materials as THREE.Material[] | undefined;
        mats?.forEach(m => m.dispose());
        shadow.traverse(obj => {
          const mesh = obj as THREE.Mesh;
          if (mesh.geometry) mesh.geometry.dispose();
        });
        root?.traverse(obj => {
          const mesh = obj as THREE.SkinnedMesh;
          if (mesh.isSkinnedMesh) mesh.geometry.dispose();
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
