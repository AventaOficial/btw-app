export default function Burst({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="burst" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const d = 28 + (i % 4) * 10;
        return <i key={i} style={{ ['--dx' as string]: `${Math.cos(a) * d}px`, ['--dy' as string]: `${Math.sin(a) * d}px`, animationDelay: `${i * 12}ms` }} />;
      })}
    </div>
  );
}
