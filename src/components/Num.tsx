import { useEffect, useRef, useState } from 'react';

export default function Num({ value, format }: { value: number; format?: (n: number) => string }) {
  const prev = useRef(value);
  const [pop, setPop] = useState(false);
  useEffect(() => {
    if (prev.current === value) return;
    prev.current = value;
    setPop(true);
    const id = window.setTimeout(() => setPop(false), 280);
    return () => clearTimeout(id);
  }, [value]);
  return <span className={`mono inline-block tabular-nums ${pop ? 'num-pop' : ''}`}>{format ? format(value) : value}</span>;
}
