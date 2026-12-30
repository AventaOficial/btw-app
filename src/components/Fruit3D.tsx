import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { FruitId } from '../store';
import { registerStage, setStageVisible, unregisterStage, webglAvailable } from '../lib/btw3dEngine';
import { createHatchUniforms, makeSolidHatchMaterial, makeWireHatchMaterial } from '../lib/hatchMaterial';
import { buildFruit, cloneWire } from '../lib/fruitModels';

export default function Fruit3D({ fruit, progress, recorded }: { fruit: FruitId; progress: number; recorded: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(!webglAvailable());
  const live = useRef({ progress, recorded });
  live.current = { progress, recorded };

  useEffect(() => {
    const el = canvas.current;
    const wrap = host.current;
    if (!el || !wrap) return;
    if (!webglAvailable()) { setFallback(true); return; }

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 30);
    const dist = fruit === 'casa' ? 3.55 : fruit === 'moto' ? 3.15 : 3.25;
    camera.position.set(dist * 0.78, 1.35, dist * 0.82);
    camera.lookAt(0, 0.58, 0);

    const uniforms = createHatchUniforms();
    uniforms.uScan.value = 1;
    const solidMat = makeSolidHatchMaterial(uniforms, 0xdedee2);
    const wireMat = makeWireHatchMaterial();
    const model = buildFruit(fruit, solidMat);
    const wire = cloneWire(model, wireMat);
    scene.add(model, wire);

    const grid = new THREE.GridHelper(3.2, 16, 0x6a6a70, 0x2a2a2e);
    grid.position.y = 0.001;
    scene.add(grid);

    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(1.6, 2.4, 1.4);
    const rim = new THREE.DirectionalLight(0xffffff, 1.2);
    rim.position.set(-1.2, 1.8, -1.6);
    scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.16));

    const bounds = (model.userData.bounds ?? { minY: 0, maxY: 1.2 }) as { minY: number; maxY: number };
    uniforms.uMinY.value = bounds.minY;
    uniforms.uMaxY.value = bounds.maxY;

    const stage = registerStage({
      canvas: el,
      scene,
      camera,
      kind: 'fruit',
      ascii: false,
      update: (_dt, time) => {
        const value = live.current.recorded ? Math.max(0, Math.min(100, live.current.progress)) : 0;
        const p = value / 100;
        uniforms.uTime.value = time;
        uniforms.uBoil.value = reduced ? 0 : 1;
        uniforms.uProgress.value = p;
        uniforms.uRim.value = 0.75;
        const blueprint = value <= 0;
        model.visible = !blueprint;
        wire.visible = blueprint || p < 0.995;
        wireMat.opacity = blueprint ? 0.78 : 0.28 + (1 - p) * 0.4;
        const lookY = (model.userData.lookY as number) ?? 0.58;
        if (!reduced) {
          const ang = 0.72 + Math.sin(time * 0.35) * 0.38;
          camera.position.set(Math.sin(ang) * dist, 1.32, Math.cos(ang) * dist);
        } else {
          camera.position.set(dist * 0.78, 1.35, dist * 0.82);
        }
        camera.lookAt(0, lookY, 0);
      },
      dispose: () => {
        solidMat.dispose();
        wireMat.dispose();
        model.traverse(obj => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh) mesh.geometry.dispose();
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
  }, [fruit]);

  if (fallback) {
    return <div className="my-2 grid h-36 place-items-center text-xs text-white/45">Modelo 3D no disponible en este navegador.</div>;
  }

  return (
    <div ref={host} className="hero-stage my-2" data-btw-fruit={fruit}>
      <canvas ref={canvas} role="img" aria-label={`Modelo 3D de ${fruit}`} className="mx-auto block h-40 w-full" />
    </div>
  );
}
