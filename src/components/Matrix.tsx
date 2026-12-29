import { day } from '../store';
export default function Matrix({ dates }: { dates: string[] }) {
  return <div className="grid grid-cols-7 gap-1" aria-label="Últimos 35 días">
    {Array.from({ length: 35 }, (_, i) => <span key={i} className={`h-2.5 rounded-sm ${dates.includes(day(i - 34)) ? 'bg-white' : 'bg-white/10'}`} />)}
  </div>;
}
