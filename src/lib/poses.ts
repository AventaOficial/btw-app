const cache: Record<string, HTMLImageElement> = {};

export function poseUrl(name: 'caida' | 'ascenso') {
  const base = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  return `${base}poses/${name}.png`;
}

export function loadPose(name: 'caida' | 'ascenso') {
  if (cache[name]?.complete) return Promise.resolve(cache[name]);
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = cache[name] ?? new Image();
    cache[name] = img;
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = poseUrl(name);
  });
}

export function morphPoses(
  ctx: CanvasRenderingContext2D,
  fall: HTMLImageElement,
  rise: HTMLImageElement,
  t: number,
  boil: number,
) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  const tmp = document.createElement('canvas');
  tmp.width = w; tmp.height = h;
  const a = tmp.getContext('2d');
  const bCan = document.createElement('canvas');
  bCan.width = w; bCan.height = h;
  const b = bCan.getContext('2d');
  if (!a || !b) return;
  a.drawImage(fall, 0, 0, w, h);
  b.drawImage(rise, 0, 0, w, h);
  const fa = a.getImageData(0, 0, w, h);
  const fb = b.getImageData(0, 0, w, h);
  const out = ctx.createImageData(w, h);
  const k = Math.max(0, Math.min(1, t));
  for (let y = 0; y < h; y++) {
    const j = Math.round(Math.sin((y + boil) * 0.35) * 0.6);
    for (let x = 0; x < w; x++) {
      const xs = Math.max(0, Math.min(w - 1, x + j));
      const i = (y * w + x) * 4;
      const ia = (y * w + xs) * 4;
      const aa = fa.data[ia + 3], ab = fb.data[ia + 3];
      const alpha = aa * (1 - k) + ab * k;
      out.data[i] = 255; out.data[i + 1] = 255; out.data[i + 2] = 255; out.data[i + 3] = alpha;
    }
  }
  ctx.putImageData(out, 0, 0);
}
