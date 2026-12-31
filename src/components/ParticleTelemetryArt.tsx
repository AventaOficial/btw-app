import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ARTWORKS, fitCloud, lerpCloud, liveFoci, loadArtImage, particleBudget,
  sampleInk, valueNoise, type Cloud,
} from '../lib/particleArt';

type HotToken = { id: string; text: string; focus: number };
type CodePart = string | HotToken;
type CodeLine = { n: number; parts: CodePart[] };

const CODE: CodeLine[] = [
  { n: 1376, parts: ['def rise(progress, k6):'] },
  { n: 1377, parts: ['  if idle(still, k4):'] },
  { n: 1378, parts: ['    q = [focus(s, ', { id: 't96', text: '0.96', focus: 0 }, ')]'] },
  { n: 1379, parts: ['    s *= lean(mission, 2.46)'] },
  { n: 1380, parts: ['  return resolve(z[40]) / ', { id: 't805', text: '0.805', focus: 1 }] },
  { n: 1812, parts: ['def step(u, u, k1):'] },
  { n: 1813, parts: ['  y = torch.exp(s[61] + s[21])'] },
  { n: 1814, parts: ['  w *= v[24]'] },
  { n: 1815, parts: ['  while (r * 4.05) / 8.24 > k4:'] },
  { n: 1816, parts: ['    r *= z[7:81].mean()'] },
  { n: 1817, parts: ['  return s'] },
  { n: 754, parts: ['if r[23] < k4:'] },
  { n: 755, parts: ['  z -= lean(u, damp(u, s - k2))'] },
  { n: 744, parts: ['def drift(r, u, k0):'] },
  { n: 745, parts: ['  z += ease(r, ', { id: 't213', text: '2.13', focus: 2 }, ')'] },
  { n: 746, parts: ['  v *= w[14:39].mean()'] },
  { n: 747, parts: ['  return calm(s, v - k3)'] },
  { n: 1002, parts: ['X, Y = show(y, ', { id: 't014', text: '0.14', focus: 0 }, ')'] },
  { n: 1003, parts: ['a += r[8:87].mean()'] },
  { n: 263, parts: ['if w[18:52].mean() < k7:'] },
  { n: 264, parts: ['  x += x * k1'] },
];

const HOT = CODE.flatMap(line => line.parts.filter((p): p is HotToken => typeof p !== 'string'));
const TRACE_VERBS = ['focus', 'resolve', 'rise', 'lock', 'release', 'drift', 'spark', 'weave', 'touch'];

type SampleBank = {
  riseA: Cloud;
  riseB: Cloud;
  rest: Cloud[];
};

function emptyCloud(count: number): Cloud {
  return { xy: new Float32Array(count * 2), count };
}

export default function ParticleTelemetryArt({
  progress, pulse,
}: { progress: number; pulse: number }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const tokenRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const tel = useRef<Record<string, HTMLElement | null>>({});
  const live = useRef({ progress, pulse, art: 0, hot: 0, reduced: false });
  const [art, setArt] = useState(0);
  const [hot, setHot] = useState(0);
  const [trace, setTrace] = useState<string[]>(() => seedTrace(0));
  const [ready, setReady] = useState(false);
  const artwork = ARTWORKS[art];
  live.current.progress = progress;
  live.current.pulse = pulse;
  live.current.art = art;
  live.current.hot = hot;

  const hotIds = useMemo(() => {
    const a = HOT[hot % HOT.length];
    const b = HOT[(hot + 2) % HOT.length];
    return new Set([a.id, b.id]);
  }, [hot]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setHot(n => n + 1);
    }, 180 + Math.floor(Math.random() * 220));
    return () => clearInterval(id);
  }, [hot]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTrace(prev => {
        const next = prev.slice(1);
        next.push(makeTrace(live.current.art, next.length + Date.now()));
        return next;
      });
    }, 210);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const wrap = host.current;
    const el = canvas.current;
    if (!wrap || !el) return;
    const ctx = el.getContext('2d', { alpha: false });
    if (!ctx) return;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    live.current.reduced = reduced;
    let raf = 0;
    let running = true;
    let visible = true;
    let bank: SampleBank | null = null;
    let count = 2600;
    let px = new Float32Array(0);
    let py = new Float32Array(0);
    let tx = new Float32Array(0);
    let ty = new Float32Array(0);
    let fromX = new Float32Array(0);
    let fromY = new Float32Array(0);
    let morph = 1;
    let morphStart = 0;
    let lastArt = -1;
    let lastProgress = -1;
    let seenPulse = pulse;
    let pulseT = 0;
    let frame = 0;
    const t0 = performance.now();
    let lastNow = t0;
    let cssW = 0, cssH = 0, dpr = 1;

    const fitBox = () => ({
      x: cssW * 0.14,
      y: cssH * 0.18,
      w: cssW * 0.72,
      h: cssH * 0.56,
    });

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      cssW = Math.max(1, Math.round(r.width));
      cssH = Math.max(1, Math.round(r.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(cssW * dpr);
      el.height = Math.round(cssH * dpr);
      el.style.width = `${cssW}px`;
      el.style.height = `${cssH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, cssW, cssH);
    };

    const applyTargets = (cloud: Float32Array, n: number, snap: boolean) => {
      const fitted = fitCloud(cloud, n, fitBox());
      if (snap || tx.length !== n) {
        px = new Float32Array(n);
        py = new Float32Array(n);
        tx = new Float32Array(n);
        ty = new Float32Array(n);
        fromX = new Float32Array(n);
        fromY = new Float32Array(n);
        for (let i = 0; i < n; i++) {
          tx[i] = fitted[i * 2];
          ty[i] = fitted[i * 2 + 1];
          px[i] = tx[i];
          py[i] = ty[i];
        }
        morph = 1;
        morphStart = 0;
        return;
      }
      for (let i = 0; i < n; i++) {
        fromX[i] = px[i];
        fromY[i] = py[i];
        tx[i] = fitted[i * 2];
        ty[i] = fitted[i * 2 + 1];
      }
      morph = 0;
      morphStart = performance.now();
    };

    const cloudFor = (index: number, prog: number) => {
      if (!bank) return emptyCloud(count);
      if (index === 0) {
        const mixed = new Float32Array(count * 2);
        lerpCloud(bank.riseA.xy, bank.riseB.xy, prog / 100, mixed);
        return { xy: mixed, count };
      }
      return bank.rest[index - 1] ?? emptyCloud(count);
    };

    const drawHudLines = () => {
      const root = svg.current;
      const stage = host.current;
      if (!root || !stage) return;
      const box = stage.getBoundingClientRect();
      const artBox = fitBox();
      const foci = liveFoci(px, py, px.length).map(f => ({
        x: Math.min(artBox.x + artBox.w, Math.max(artBox.x, f.x)),
        y: Math.min(artBox.y + artBox.h, Math.max(artBox.y, f.y)),
      }));
      const ids = [HOT[live.current.hot % HOT.length], HOT[(live.current.hot + 2) % HOT.length]];
      const lines = root.querySelectorAll('line');
      const marks = root.querySelectorAll('g.pta-mark');
      ids.forEach((token, i) => {
        const node = tokenRefs.current[token.id];
        const line = lines[i] as SVGLineElement | undefined;
        const mark = marks[i] as SVGGElement | undefined;
        if (!node || !line || !mark || px.length < 8) return;
        const tr = node.getBoundingClientRect();
        const focus = foci[token.focus % foci.length];
        const x1 = tr.left + tr.width / 2 - box.left;
        const y1 = tr.top + tr.height / 2 - box.top;
        const x2 = focus.x;
        const y2 = focus.y;
        line.setAttribute('x1', x1.toFixed(1));
        line.setAttribute('y1', y1.toFixed(1));
        line.setAttribute('x2', x2.toFixed(1));
        line.setAttribute('y2', y2.toFixed(1));
        const s = 7;
        mark.setAttribute('transform', `translate(${(x2 - s).toFixed(1)} ${(y2 - s).toFixed(1)})`);
      });
    };

    const paintTelemetry = (now: number) => {
      const t = (now - t0) / 1000;
      const q = (n: number, d = 2) => n.toFixed(d);
      const jitter = (base: number, amp: number, speed: number) => base + Math.sin(t * speed + base) * amp + (Math.random() - 0.5) * amp * 0.35;
      setTel('time', q(t, 2).padStart(5, '0'));
      setTel('frame', String(frame).padStart(3, '0'));
      setTel('still', q(jitter(0.06, 0.03, 7.2), 2));
      setTel('veil', String(Math.round(jitter(243, 18, 3.1))));
      setTel('tracev', q(jitter(13.1, 1.4, 4.4), 1));
      for (let i = 0; i < 8; i++) setTel(`k${i}`, q(jitter(-26.2 + i * 0.04, 0.35, 5 + i * 0.3), 1));
      for (let i = 0; i < 5; i++) setTel(`q${i}`, q(jitter(3.6 + i * 0.12, 0.4, 6 + i * 0.2), 1));
      setTel('idle', `${q(jitter(0.31, 0.04, 2.2), 2)}  idle`);
    };

    const setTel = (key: string, value: string) => {
      const node = tel.current[key];
      if (node && node.textContent !== value) node.textContent = value;
    };

    const tick = (now: number) => {
      if (!running) return;
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      frame++;
      const state = live.current;
      const prog = state.progress;
      if (bank && (state.art !== lastArt || (state.art === 0 && Math.abs(prog - lastProgress) > 0.4) || tx.length !== count)) {
        const snap = lastArt < 0 || tx.length !== count;
        applyTargets(cloudFor(state.art, prog).xy, count, snap);
        lastArt = state.art;
        lastProgress = prog;
      }
      if (state.pulse !== seenPulse) {
        seenPulse = state.pulse;
        pulseT = 1;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      if (pulseT > 0) pulseT = Math.max(0, pulseT - dt * 1.1);

      const time = (now - t0) / 1000;
      if (!reduced) {
        if (morph < 1) morph = morphStart ? Math.min(1, (now - morphStart) / 420) : 1;
        const ease = morph * morph * (3 - 2 * morph);
        const breath = 1 + Math.sin(time * 1.35) * 0.012;
        const cx = cssW * 0.5, cy = cssH * 0.38;
        for (let i = 0; i < count; i++) {
          const gx = fromX[i] + (tx[i] - fromX[i]) * ease;
          const gy = fromY[i] + (ty[i] - fromY[i]) * ease;
          const n1 = valueNoise(gx * 0.035 + time * 0.22, gy * 0.035);
          const n2 = valueNoise(gx * 0.035, gy * 0.035 + time * 0.19);
          const boil = 0.38;
          let x = gx + (n1 - 0.5) * boil * 2.1;
          let y = gy + (n2 - 0.5) * boil * 2.1;
          x = cx + (x - cx) * breath;
          y = cy + (y - cy) * breath;
          if (pulseT > 0) {
            x += (x - cx) * pulseT * 0.08;
            y += (y - cy) * pulseT * 0.08;
          }
          px[i] += (x - px[i]) * 0.22;
          py[i] += (y - py[i]) * 0.22;
        }
      }

      ctx.fillStyle = reduced ? '#000' : 'rgba(0,0,0,0.78)';
      ctx.fillRect(0, 0, cssW, cssH);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < count; i++) {
        const x = px[i], y = py[i];
        const spark = (i * 17 + frame) % 19 === 0;
        ctx.fillStyle = spark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)';
        ctx.fillRect(x - 0.7, y - 0.7, spark ? 2.2 : 1.8, spark ? 2.2 : 1.8);
        ctx.fillStyle = spark ? 'rgba(255,255,255,0.98)' : 'rgba(236,236,236,0.82)';
        ctx.fillRect(x, y, spark ? 1.05 : 0.85, spark ? 1.05 : 0.85);
      }
      ctx.globalCompositeOperation = 'source-over';

      if (frame % 2 === 0) paintTelemetry(now);
      drawHudLines();
      if (el.dataset.ready !== '1' && bank) {
        el.dataset.ready = '1';
        setReady(true);
      }
    };

    const boot = async () => {
      resize();
      count = particleBudget(cssW);
      try {
        const riseImg = await loadArtImage(ARTWORKS[0].src);
        const restImgs = await Promise.all(ARTWORKS.slice(1).map(a => loadArtImage(a.src)));
        bank = {
          riseA: sampleInk(riseImg, count, 'dark', { x: 0.08, y: 0.02, w: 0.84, h: 0.46 }, { darkCut: ARTWORKS[0].darkCut }),
          riseB: sampleInk(riseImg, count, 'dark', { x: 0.08, y: 0.50, w: 0.84, h: 0.48 }, { darkCut: ARTWORKS[0].darkCut }),
          rest: restImgs.map((img, i) => {
            const art = ARTWORKS[i + 1];
            return sampleInk(img, count, art.mode, art.crop, { darkCut: art.darkCut, lightCut: art.lightCut });
          }),
        };
        if (bank.riseA.count < 8) bank.riseA = sampleInk(riseImg, count, 'dark');
        if (bank.riseB.count < 8) bank.riseB = sampleInk(riseImg, count, 'dark');
      } catch (err) {
        console.warn(err);
      }
      if (!running) return;
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.04 });
    io.observe(wrap);
    const ro = new ResizeObserver(() => {
      resize();
      if (bank) applyTargets(cloudFor(live.current.art, live.current.progress).xy, count, true);
    });
    ro.observe(wrap);
    boot();

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  return (
    <div className="space-y-2">
      <div className="pta-switch" role="tablist" aria-label="Obras animadas">
        {ARTWORKS.map((item, i) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={i === art}
            className={`hit rounded-full px-2.5 text-[11px] ${i === art ? 'bg-white/15' : 'text-white/50'}`}
            onClick={() => setArt(i)}
          >
            {item.short}
          </button>
        ))}
      </div>
      <div
        ref={host}
        className="pta"
        data-btw-hero="particles"
        data-artwork={artwork.id}
        data-ready={ready ? '1' : '0'}
      >
        <canvas ref={canvas} role="img" aria-label={artwork.title} />
        <svg ref={svg} className="pta-svg" aria-hidden="true">
          <line /><line />
          <g className="pta-mark"><path d="M0 4 V0 H4 M10 0 H14 V4 M14 10 V14 H10 M4 14 H0 V10" /></g>
          <g className="pta-mark"><path d="M0 4 V0 H4 M10 0 H14 V4 M14 10 V14 H10 M4 14 H0 V10" /></g>
        </svg>
        <div className="pta-grain" aria-hidden="true" />
        <dl className="pta-tel mono">
          <div><dt>time</dt><dd ref={n => { tel.current.time = n; }}>00.00</dd></div>
          <div><dt>frame</dt><dd ref={n => { tel.current.frame = n; }}>000</dd></div>
          <div><dt>veil</dt><dd ref={n => { tel.current.veil = n; }}>243</dd></div>
          <div><dt>still</dt><dd ref={n => { tel.current.still = n; }}>0.06</dd></div>
          <div><dt>trace</dt><dd ref={n => { tel.current.tracev = n; }}>13.1</dd></div>
          {Array.from({ length: 8 }, (_, i) => (
            <div key={`k${i}`}><dt>{`k${i}`}</dt><dd ref={n => { tel.current[`k${i}`] = n; }}>-26.2</dd></div>
          ))}
          {Array.from({ length: 5 }, (_, i) => (
            <div key={`q${i}`}><dt>{`q${i}`}</dt><dd ref={n => { tel.current[`q${i}`] = n; }}>3.6</dd></div>
          ))}
          <div className="pta-idle"><dd ref={n => { tel.current.idle = n; }}>0.31 idle</dd></div>
        </dl>
        <ol className="pta-trace mono" aria-hidden="true">
          {trace.map((line, i) => <li key={`${line}-${i}`}>{line}</li>)}
        </ol>
        <pre className="pta-code mono">
          {CODE.map(line => (
            <div key={line.n}>
              <span className="pta-ln">{line.n}</span>
              {line.parts.map((part, i) => typeof part === 'string' ? <span key={i}>{part}</span> : (
                <span
                  key={part.id}
                  ref={n => { tokenRefs.current[part.id] = n; }}
                  className={hotIds.has(part.id) ? 'pta-hot' : undefined}
                  data-hot={hotIds.has(part.id) ? '1' : '0'}
                >{part.text}</span>
              ))}
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}

function seedTrace(art: number) {
  return Array.from({ length: 14 }, (_, i) => makeTrace(art, i + 3));
}

function makeTrace(art: number, seed: number) {
  const verb = TRACE_VERBS[(art + seed) % TRACE_VERBS.length];
  const a = 10 + ((seed * 17) % 90);
  const b = 480 + ((seed * 29) % 420);
  const c = 520 + ((seed * 13) % 430);
  return `${verb}(${a})  ${b}  ${c}`;
}
