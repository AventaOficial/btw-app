import { useState } from 'react';
import Num from '../components/Num';
import { day, money, usePersist, type Tx, type Wallet } from '../store';
import { pushToast } from '../lib/toast';

const WALLETS = ['todas', 'personal', 'trabajo', 'negocios'] as const;
const RANGES = { Hoy: 0, '7D': 6, '1M': 29, '6M': 182, '1A': 364 };
const CATS = ['Operación / Negocios', 'Vida / Salud', 'Moto / Movilidad'];
const SHADE = ['#fff', '#a3a3a3', '#525252'];
const sum = (l: Tx[]) => l.reduce((a, t) => a + t.amount, 0);

function spark(values: number[]) {
  if (values.length < 2) return { d: '', x: 110, y: 22 };
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const pts = values.map((v, i) => ({ x: (i / (values.length - 1)) * 110 + 4, y: 40 - ((v - min) / span) * 32 }));
  return { d: pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' '), x: pts[pts.length - 1].x, y: pts[pts.length - 1].y };
}

export default function Finanzas() {
  const [txs, setTxs] = usePersist<Tx[]>('btw.txs', []);
  const [opening, setOpening] = usePersist('btw.opening', 0);
  const [wallet, setWallet] = useState<(typeof WALLETS)[number]>('todas'), [range, setRange] = useState<keyof typeof RANGES>('1M');
  const [f, setF] = useState({ concept: '', amount: '', type: 'inc' as Tx['type'], wallet: 'personal' as Wallet, category: CATS[0] });
  const [shake, setShake] = useState(false);
  const [openDraft, setOpenDraft] = useState(String(opening || ''));
  const mine = txs.filter(t => wallet === 'todas' || t.wallet === wallet);
  const shown = mine.filter(t => t.date >= day(-RANGES[range]));
  const inc = shown.filter(t => t.type === 'inc'), exp = shown.filter(t => t.type === 'exp');
  const balance = (wallet === 'todas' ? opening : 0) + sum(mine.filter(t => t.type === 'inc')) - sum(mine.filter(t => t.type === 'exp'));
  const series = [...shown].reverse().reduce<number[]>((acc, t) => {
    const prev = acc[acc.length - 1] ?? ((wallet === 'todas' ? opening : 0));
    acc.push(prev + (t.type === 'inc' ? t.amount : -t.amount));
    return acc;
  }, [wallet === 'todas' ? opening : 0]);
  const total = sum(exp); let used = 0;
  const line = spark(series);

  return <section className="stagger space-y-3">
    <p className="label">Finanzas</p>
    <h1 className="display text-3xl font-semibold">Flujo</h1>
    <div className="chips">{WALLETS.map(w => <button key={w} className={`${w === wallet ? 'btn' : 'ghost'} capitalize`} onClick={() => setWallet(w)}>{w}</button>)}</div>
    <div className="flex gap-1">{(Object.keys(RANGES) as (keyof typeof RANGES)[]).map(r => <button key={r} className={`${r === range ? 'ghost bg-white/15' : 'ghost'} min-w-0 flex-1 !px-1`} onClick={() => setRange(r)}>{r}</button>)}</div>
    <div className="card tilt">
      <p className="label">Balance</p>
      <p className="text-2xl font-bold"><Num value={balance} format={money} /></p>
      <svg viewBox="0 0 118 44" className="mt-2 h-16 w-full" aria-hidden="true">
        {[8, 16, 24, 32, 40].map(y => <line key={y} x1="0" x2="118" y1={y} y2={y} stroke="rgba(255,255,255,0.07)" />)}
        {[20, 40, 60, 80, 100].map(x => <line key={x} x1={x} x2={x} y1="4" y2="42" stroke="rgba(255,255,255,0.07)" />)}
        <path className="draw" d={line.d} fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" pathLength={100} />
        <circle className="glow-node" cx={line.x} cy={line.y} r="2.4" fill="#fff" />
      </svg>
      <div className="bento mt-3">
        <div><p className="label">Ingresos</p><p className="text-sm">{money(sum(inc))}</p></div>
        <div><p className="label">Gastos</p><p className="text-sm">{money(total)}</p></div>
      </div>
    </div>
    <form className="card space-y-2" onSubmit={e => {
      e.preventDefault();
      const n = Number(openDraft);
      if (!Number.isFinite(n)) return;
      const prev = opening;
      setOpening(n);
      pushToast('Saldo inicial guardado', () => { setOpening(prev); setOpenDraft(String(prev || '')); });
    }}>
      <p className="label">Saldo inicial</p>
      <input className="field" type="number" step="0.01" placeholder="0.00" aria-label="Saldo inicial" value={openDraft} onChange={e => setOpenDraft(e.target.value)} />
      <button className="ghost w-full">Guardar saldo inicial</button>
    </form>
    <div className="card text-sm"><h2 className="font-semibold">Fuentes de ingresos</h2>{inc.length ? [...new Set(inc.map(t => t.concept))].map(c => <p key={c} className="flex justify-between gap-2"><span>{c}</span><span className="mono">{money(sum(inc.filter(t => t.concept === c)))}</span></p>) : <p className="text-xs text-white/50">Sin ingresos en este rango.</p>}</div>
    <div className="card text-sm"><h2 className="font-semibold">Gastos</h2>
      <svg viewBox="0 0 36 36" className="mx-auto my-2 h-28 -rotate-90" aria-hidden="true"><circle cx="18" cy="18" r="14" fill="none" stroke="#fff" strokeOpacity=".1" strokeWidth="5" />
        {total > 0 && CATS.map((c, i) => { const pct = sum(exp.filter(t => t.category === c)) / total * 100, offset = -used; used += pct; return <circle key={c} cx="18" cy="18" r="14" fill="none" stroke={SHADE[i]} strokeWidth="5" pathLength={100} strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset={offset} />; })}</svg>
      {CATS.map((c, i) => { const l = exp.filter(t => t.category === c); return <details key={c} className="py-1"><summary className="hit"><span style={{ color: SHADE[i] }}>■</span> {c}: {money(sum(l))}</summary>{l.map(t => <p key={t.id} className="flex justify-between gap-2 text-xs"><span>{t.concept}</span><span>{money(t.amount)}</span></p>)}</details>; })}
    </div>
    <div className="card space-y-2 text-sm">
      <h2 className="font-semibold">Movimientos</h2>
      {!shown.length && <p className="text-xs text-white/50">Sin movimientos en este rango.</p>}
      {shown.map(t => <div key={t.id} className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate">{t.concept}</p>
          <p className="text-[11px] text-white/45">{t.date} · {t.wallet} · {t.type === 'inc' ? 'Ingreso' : 'Gasto'}</p>
        </div>
        <span className="mono shrink-0 text-xs">{t.type === 'inc' ? '+' : '−'}{money(t.amount)}</span>
        <button className="ghost !min-h-[40px] px-3 text-[11px]" onClick={() => {
          const prev = txs;
          setTxs(txs.filter(x => x.id !== t.id));
          pushToast('Movimiento eliminado', () => setTxs(prev));
        }}>Quitar</button>
      </div>)}
    </div>
    <form className={`card space-y-2 ${shake ? 'shake' : ''}`} onSubmit={e => {
      e.preventDefault();
      const amount = Number(f.amount);
      if (!(amount > 0) || !f.concept.trim()) { setShake(true); window.setTimeout(() => setShake(false), 300); return; }
      const row = { ...f, amount, id: Date.now(), date: day() };
      setTxs([row, ...txs]);
      setF({ ...f, concept: '', amount: '' });
      pushToast('Movimiento guardado', () => setTxs(list => list.filter(t => t.id !== row.id)));
    }}>
      <input className="field" required placeholder="Concepto" aria-label="Concepto" value={f.concept} onChange={e => setF({ ...f, concept: e.target.value })} />
      <input className="field" required type="number" min="0.01" step="0.01" placeholder="Monto MXN" aria-label="Monto" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} />
      <select className="field" aria-label="Tipo" value={f.type} onChange={e => setF({ ...f, type: e.target.value as Tx['type'] })}><option value="inc">Ingreso</option><option value="exp">Gasto</option></select>
      <select className="field capitalize" aria-label="Wallet" value={f.wallet} onChange={e => setF({ ...f, wallet: e.target.value as Wallet })}>{WALLETS.slice(1).map(w => <option key={w}>{w}</option>)}</select>
      {f.type === 'exp' && <select className="field" aria-label="Categoría" value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{CATS.map(c => <option key={c}>{c}</option>)}</select>}
      <button className="btn w-full">Guardar movimiento</button>
    </form>
  </section>;
}
