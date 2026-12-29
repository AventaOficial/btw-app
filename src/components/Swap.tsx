export default function Swap({ a, b, on }: { a: string; b: string; on: boolean }) {
  return (
    <span className="swap">
      <span className={on ? 'off' : 'on'}>{a}</span>
      <span className={on ? 'on' : 'off'}>{b}</span>
    </span>
  );
}
