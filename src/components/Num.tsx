import { useEffect, useRef, useState } from 'react';

export default function Num({ value, format }: { value: number; format?: (n: number) => string }) {
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduced) { setShown(value); from.current = value; return; }
    const startVal = from.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 420);
      const eased = 1 - (1 - k) ** 3;
      const next = startVal + (value - startVal) * eased;
      setShown(next);
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);
  const text = format ? format(shown) : (Number.isInteger(value) ? Math.round(shown) : shown);
  return <span className="mono inline-block tabular-nums">{text}</span>;
}
