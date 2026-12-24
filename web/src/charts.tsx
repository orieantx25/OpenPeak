import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Key, L, useWidth } from './art.tsx'
import { brief, companies } from './data.ts'
import { mix, rank, returns, scores, sheet, type Step } from './lib/analysis.ts'
import { deriveAll, get, health, type Derived, type N } from './lib/finance.ts'
import { PARTS } from './lib/story.ts'
import type { Company } from './lib/types.ts'
import { cr, fmt } from './ui.tsx'

const n0 = (v: number) => `${v < 0 ? '−' : ''}₹${Math.round(Math.abs(v)).toLocaleString('en-IN')}`
export const Panel = ({ title, note, children, wide }: { title: string; note?: string; children: React.ReactNode; wide?: boolean }) => <figure className={`card p-5 sm:p-7 min-w-0 ${wide ? 'lg:col-span-2' : ''}`}><figcaption><h3 className="text-2xl">{title}</h3>{note && <p className="text-muted mt-2">{note}</p>}</figcaption><div className="mt-5">{children}</div></figure>

/** Each row starts where the one above ended, so the eye can follow the money down the page. */
export function Walk({ steps }: { steps: Step[] }) {
  const [ref, W] = useWidth<HTMLDivElement>(560), narrow = W < 480, left = narrow ? 0 : 200, rowH = narrow ? 54 : 40, right = 92, ends = steps.flatMap((s) => [s.from, s.to]), lo = Math.min(0, ...ends), hi = Math.max(0, ...ends), x = (v: number) => left + ((v - lo) / (hi - lo || 1)) * (W - left - right), H = steps.length * rowH
  return <div ref={ref}><svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={steps.map((s) => `${s.label} ${n0(s.total ? s.to : s.to - s.from)} crore`).join(', ')}>
    <line x1={x(0)} x2={x(0)} y1="0" y2={H} stroke="var(--line)" strokeWidth="2" />
    {steps.map((s, i) => { const y = i * rowH + (narrow ? 22 : 6), h = rowH - (narrow ? 28 : 12), a = Math.min(s.from, s.to), v = s.total ? s.to : s.to - s.from, up = v >= 0, w = Math.max(3, x(Math.max(s.from, s.to)) - x(a)), next = steps[i + 1]
      return <g key={s.label} style={{ '--i': i } as React.CSSProperties}><L x={0} y={narrow ? y - 6 : y + h / 2 + 5} size={14} bold={s.total} halo={narrow ? 'var(--card)' : undefined}>{s.label}</L><rect className={up ? 'widen' : 'widen from-right'} x={x(a)} y={y} width={w} height={h} rx="4" fill={s.total ? 'var(--ink)' : up ? 'var(--c2)' : 'var(--s3)'} />
        {next && <line className="late-in" x1={x(s.to)} x2={x(s.to)} y1={y + h} y2={y + rowH} stroke="var(--muted)" strokeDasharray="2 3" />}<L x={W} y={y + h / 2 + 5} end size={14} bold={s.total}>{s.total ? n0(v) : `${up ? '+' : '−'}₹${Math.round(Math.abs(v)).toLocaleString('en-IN')}`}</L></g> })}
  </svg></div>
}

/** The ₹100 picture for every year, side by side. */
export function Mix({ c }: { c: Company }) {
  const [ref, W] = useWidth<HTMLDivElement>(900), rows = mix(c), top = Math.max(100, ...rows.map((r) => r.h.total)), x = (v: number) => 52 + (v / top) * (W - 56), rowH = 54, H = rows.length * rowH + 30
  if (!rows.length) return <p>One of the costs was not found, so this picture cannot be drawn.</p>
  return <><div ref={ref}><svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={rows.map((r) => `${r.fy}: ${PARTS.map((p, i) => `${p} ₹${r.h.parts[i]}`).join(', ')}`).join('. ')}>
    {rows.map((r, k) => { let at = 0; const y = k * rowH + 6, cells = [...r.h.parts, Math.max(0, r.h.kept)]
      return <g key={r.fy} style={{ '--i': k } as React.CSSProperties}><L x={0} y={y + 26} size={14} bold>{r.fy}</L><g className="widen">{cells.map((v, i) => { const a = at; at += v; const w = x(at) - x(a) - 2; return v > 0 && <g key={i}><rect x={x(a)} y={y} width={Math.max(1, w)} height="40" rx="4" fill={i === 5 ? 'var(--ink)' : `var(--c${i + 1})`} />{w > 34 && <text x={x(a) + w / 2} y={y + 26} textAnchor="middle" fontSize="15" fontWeight="760" fill={i === 5 ? 'var(--paper)' : i === 2 ? '#170f3d' : '#fff'}>{v}</text>}</g> })}</g></g> })}
    <line x1={x(100)} x2={x(100)} y1="0" y2={H - 24} stroke="var(--ink)" strokeWidth="2" strokeDasharray="4 4" /><L x={x(100)} y={H - 6} end={x(100) > W * 0.6} mid={x(100) <= W * 0.6} fill="var(--muted)">₹100 from customers</L>
  </svg></div><p className="text-sm text-muted mt-3 flex flex-wrap gap-x-5 gap-y-1">{PARTS.map((p, i) => <Key key={p} colour={`var(--c${i + 1})`}>{p}</Key>)}<Key colour="var(--ink)">Kept, before tax</Key></p></>
}

/** Two towers of the same scale: what it owns, and who has a claim on it. */
export function Towers({ c }: { c: Company }) {
  const [ref, W] = useWidth<HTMLDivElement>(560), y0 = c.years.at(-1)!, s = sheet(y0); if (!s) return <div ref={ref}><p>A balance sheet figure was not found, so this picture cannot be drawn.</p></div>
  const sum = (m: [string, number][]) => m.reduce((a, [, v]) => a + v, 0), max = Math.max(sum(s.owns) + s.gap, sum(s.owes)), H = 380, h = (v: number) => (v / max) * (H - 30), w = (W - 16) / 2
  const own = ['var(--c1)', 'var(--c5)', 'var(--c3)', 'var(--c4)', 'var(--c2)'], owe = ['var(--s3)', 'var(--c3)', 'var(--c5)', 'var(--c1)']
  const tower = (cells: [string, number][], cols: string[], x: number, title: string, gap = 0) => { let at = H; const put = [...cells, ...(gap ? [['Missing', gap] as [string, number]] : [])]
    return <g className="grow-up"><L x={x} y={16} bold size={16}>{title}</L>{put.map(([l, v], i) => { const hh = h(v); at -= hh; const miss = l === 'Missing'; return hh < 1 ? null : <g key={l}><title>{`${l}: ${cr(v)}`}</title><rect x={x} y={at + 1} width={w} height={Math.max(1, hh - 2)} rx="4" fill={miss ? 'none' : cols[i]} stroke={miss ? 'var(--ink)' : 'none'} strokeWidth="2" strokeDasharray="6 5" />{hh > 21 && <text x={x + 10} y={at + (hh > 44 ? 21 : hh / 2 + 5)} fontSize={W < 480 ? 12 : 13.5} fontWeight="600" fill={miss ? 'var(--ink)' : cols[i] === 'var(--c3)' ? '#170f3d' : '#fff'}>{l}{hh <= 44 && W >= 480 ? ` ${n0(v)}` : ''}</text>}{hh > 44 && <text x={x + 10} y={at + 42} fontSize="17" fontWeight="780" fill={miss ? 'var(--ink)' : cols[i] === 'var(--c3)' ? '#170f3d' : '#fff'}>{n0(v)}</text>}</g> })}</g> }
  return <div ref={ref}><svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Owns: ${s.owns.map(([l, v]) => `${l} ${n0(v)}`).join(', ')}. Owes: ${s.owes.map(([l, v]) => `${l} ${n0(v)}`).join(', ')}.`}>{tower(s.owns, own, 0, 'What it owns', s.gap)}{tower(s.owes, owe, w + 16, 'Who has a claim')}</svg>
    <details className="mt-3 text-sm"><summary className="text-muted">See the numbers, in ₹ crore</summary><dl className="mt-2 grid sm:grid-cols-2 gap-x-8">{[...s.owns, ...s.owes].map(([l, v]) => <div key={l} className="flex justify-between border-t border-line py-1"><dt>{l}</dt><dd className="num">{n0(v)}</dd></div>)}</dl></details></div>
}

const Mini = ({ v, suffix }: { v: { fy: string; n: N }[]; suffix: string }) => { const xs = v.map((q) => q.n ?? 0), hi = Math.max(0, ...xs), lo = Math.min(0, ...xs), y = (q: number) => 10 + ((hi - q) / (hi - lo || 1)) * 74
  return <svg viewBox="0 0 200 112" className="w-full max-w-64" role="img" aria-label={v.map((q) => `${q.fy} ${fmt(q.n, suffix, suffix === '%' ? 1 : 2)}`).join(', ')}><line x1="0" x2="200" y1={y(0)} y2={y(0)} stroke="var(--line)" strokeWidth="2" />{v.map((q, i) => q.n !== null && <rect key={q.fy} className={q.n >= 0 ? 'grow-up' : 'grow-up grow-down'} style={{ '--i': i } as React.CSSProperties} x={i * 50 + 5} y={Math.min(y(q.n), y(0))} width="40" height={Math.max(2, Math.abs(y(q.n) - y(0)))} rx="4" fill={i === v.length - 1 ? 'var(--s1)' : 'var(--muted)'} opacity={i === v.length - 1 ? 1 : 0.35} />)}{v.map((q, i) => <text key={q.fy} x={i * 50 + 25} y="108" textAnchor="middle" fontSize="12" fill="var(--muted)">{q.fy}</text>)}</svg> }
/** Return on owners' money as a multiplication anyone can follow. */
export function Recipe({ c, ds }: { c: Company; ds: Derived[] }) {
  const r = returns(c, ds), e = r.at(-1)!, at = (k: 'margin' | 'turns' | 'gearing') => r.map((q) => ({ fy: q.fy, n: q[k] }))
  const parts = [['Profit on each sale', fmt(e.margin, '%'), 'margin', '%', 'Net profit out of every ₹100 of sales'], ['Sales from each rupee owned', fmt(e.turns, '×', 2), 'turns', '×', 'Sales divided by everything it owns'], ['Stretch from other people’s money', fmt(e.gearing, '×', 2), 'gearing', '×', 'Everything it owns, divided by owners’ money']] as const
  return <div className="grid md:grid-cols-3 gap-8">{parts.map(([l, v, k, u, why], i) => <div key={k}><p className="font-semibold">{i > 0 && <span className="text-muted" aria-hidden="true">× </span>}{l}</p><p className="poster text-5xl mt-1 mb-3">{v}</p><Seenish><Mini v={at(k)} suffix={u} /></Seenish><p className="text-sm text-muted mt-1">{why}</p></div>)}</div>
}
function Seenish({ children }: { children: React.ReactNode }) { const [ref] = useWidth<HTMLDivElement>(200); return <div ref={ref}>{children}</div> }

/** The health score after each year, climbing or sliding through the published bands. */
export function Climb({ ds }: { ds: Derived[] }) {
  const [ref, W] = useWidth<HTMLDivElement>(560), H = 270, v = scores(ds).filter((s): s is { fy: string; score: number } => s.score !== null), y = (s: number) => 8 + (1 - s / 100) * (H - 40), x = (i: number) => 96 + (v.length < 2 ? 0.5 : i / (v.length - 1)) * (W - 146)
  return <div ref={ref}><svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={v.map((s) => `${s.fy}: ${s.score}`).join(', ')}>
    {([['Critical', 0, 25], ['Weak', 25, 45], ['Mixed', 45, 70], ['Strong', 70, 100]] as const).map(([l, a, b], i) => <g key={l}><rect x="0" y={y(b)} width={W} height={y(a) - y(b) - 2} rx="4" fill="var(--s1)" opacity={0.06 + i * 0.07} /><L x={10} y={y((a + b) / 2) + 5} fill="var(--muted)">{l}</L></g>)}
    <polyline className="draw" pathLength="1" points={v.map((s, i) => `${x(i)},${y(s.score)}`).join(' ')} fill="none" stroke="var(--ink)" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
    {v.map((s, i) => <g key={s.fy} className="pop" style={{ '--i': i * 3 } as React.CSSProperties}><circle cx={x(i)} cy={y(s.score)} r="8" fill="var(--sun)" stroke="var(--ink)" strokeWidth="3" /><L x={x(i)} y={s.score > 88 ? y(s.score) + 30 : y(s.score) - 16} mid bold size={20}>{s.score}</L></g>)}{v.map((s, i) => <L key={s.fy} x={x(i)} y={H - 8} mid fill="var(--muted)">{s.fy}</L>)}
  </svg></div>
}

const SPAN = [...new Set(companies.flatMap((c) => c.years.map((y) => y.fy)))].sort()
/** Every company's sales, started from the same line. */
export function Race({ list, first }: { list: Company[]; first?: string }) {
  const [ref, W] = useWidth<HTMLDivElement>(), [picked, setOn] = useState(first), H = Math.max(W < 640 ? 420 : 500, list.length * 24 + 64), right = W < 640 ? 126 : 200, fys = SPAN
  // Everyone has to start in the same year, so a company whose accounts begin later sits this one out.
  const late = list.filter((c) => c.years[0].fy !== fys[0]), rows = list.filter((c) => !late.includes(c)).flatMap((c) => { const v = c.years.map((y) => get(y, 'revenue')), a = v[0]; return a && v.every((q) => q !== null) ? [{ c, v: (v as number[]).map((q) => (q / a) * 100) }] : [] }), hi = Math.log(Math.max(...rows.flatMap((r) => r.v)) * 1.04), lo = Math.log(Math.min(...rows.flatMap((r) => r.v)) * 0.95)
  const on = rows.find((r) => r.c.id === picked)?.c.id ?? [...rows].sort((a, b) => b.v.at(-1)! - a.v.at(-1)!)[0].c.id
  const x = (i: number) => 26 + (i / (fys.length - 1)) * (W - right - 26), y = (q: number) => 14 + ((hi - Math.log(q)) / (hi - lo)) * (H - 50)
  // The scale is logarithmic, so equal slopes are equal growth and one very fast company does not flatten the rest.
  // Names are pushed apart from the top down, then back up from the bottom edge, so that none overlap or leave the chart.
  const gap = 24, spots = [...rows].sort((a, b) => b.v.at(-1)! - a.v.at(-1)!).reduce<{ id: string; y: number }[]>((l, r) => [...l, { id: r.c.id, y: Math.max(y(r.v.at(-1)!), (l.at(-1)?.y ?? -99) + gap) }], [])
  for (let i = spots.length - 1, floor = H - 40; i >= 0; i--, floor -= gap) spots[i].y = Math.min(spots[i].y, floor)
  const now = rows.find((r) => r.c.id === on) ?? rows[0]
  return <figure><p className="poster text-3xl sm:text-4xl mb-5 max-w-[30ch]" role="status">{brief(now.c)} turned ₹100 of {fys[0]} sales into ₹{Math.round(now.v.at(-1)!)} by {now.c.years.at(-1)!.fy}.</p><div ref={ref}><svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Sales by year, with the first year set to 100. Choose a company name to highlight it.">
    {fys.map((f, i) => <g key={f}><line x1={x(i)} x2={x(i)} y1="8" y2={H - 30} stroke="var(--line)" strokeWidth="2" /><L x={x(i)} y={H - 8} mid fill="var(--muted)">{f}</L></g>)}
    {[...rows].sort((a, b) => +(a.c.id === on) - +(b.c.id === on)).map((r) => { const hot = r.c.id === on, col = r.c.kind === 'startup' ? 'var(--s3)' : 'var(--s1)'; return <g key={r.c.id}><polyline className="draw" pathLength="1" points={r.v.map((q, i) => `${x(i)},${y(q)}`).join(' ')} fill="none" stroke={col} strokeWidth={hot ? 7 : 3} opacity={hot ? 1 : 0.3} strokeLinejoin="round" strokeLinecap="round" /></g> })}
    {now.v.map((q, i) => <circle key={i} cx={x(i)} cy={y(q)} r="7" fill="var(--paper)" stroke={now.c.kind === 'startup' ? 'var(--s3)' : 'var(--s1)'} strokeWidth="4" />)}
    {spots.map((s) => { const r = rows.find((q) => q.c.id === s.id)!, hot = s.id === on, yy = s.y, pick = () => setOn(s.id); return <g key={s.id} role="button" tabIndex={0} aria-pressed={hot} aria-label={`${r.c.short}: ${Math.round(r.v.at(-1)!)}`} className="cursor-pointer" onClick={pick} onMouseEnter={pick} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick() } }}><rect x={W - right + 12} y={yy - 13} width={right - 12} height={gap} fill="transparent" /><line x1={x(r.v.length - 1) + 4} y1={y(r.v.at(-1)!)} x2={W - right + 16} y2={yy} stroke="var(--line)" strokeWidth="2" /><L x={W - right + 20} y={yy + 5} size={W < 640 ? 13 : 15} bold={hot} fill={hot ? 'var(--ink)' : 'var(--muted)'}>{W < 640 ? r.c.short.split(' ')[0] : brief(r.c)} {Math.round(r.v.at(-1)!)}</L></g> })}
  </svg></div><figcaption className="text-sm text-muted mt-3 flex flex-wrap gap-x-6"><Key colour="var(--s1)">Established company</Key><Key colour="var(--s3)">Startup</Key><span>A steeper line is faster growth. Point at a name, or tap it, to follow that company.</span>{late.length > 0 && <span>Left out because the accounts here start after {fys[0]}: {late.map(brief).join(', ')}.</span>}</figcaption></figure>
}

/** All companies against all measures. Darker is better for that measure. */
export function Heat({ list, mine }: { list: Company[]; mine?: string }) {
  const rows = list.map((c) => { const ds = deriveAll(c), d = ds.at(-1)!; return { c, s: health(ds).score, d } }).sort((a, b) => (b.s ?? -1) - (a.s ?? -1))
  const cols: [string, (d: Derived) => N, (v: N) => string, boolean?][] = [['Sales growth', (d) => d.growth, (v) => fmt(v, '%', 0)], ['Operating margin', (d) => d.ebitdaMargin, (v) => fmt(v, '%', 0)], ['Interest cover', (d) => d.interestCover, (v) => fmt(v, '×')], ['Debt to owners’ money', (d) => d.debtToEquity, (v) => fmt(v, '×', 2), true], ['Return on capital', (d) => d.roce, (v) => fmt(v, '%', 0)], ['Days customers take to pay', (d) => d.receivableDays, (v) => fmt(v, '', 0), true]]
  return <><div className="overflow-x-auto"><table className="w-full border-separate border-spacing-1 min-w-[44rem]"><thead><tr><th className="text-left align-bottom p-2">Company</th>{cols.map(([l]) => <th key={l} className="align-bottom p-2 text-sm font-semibold w-[13%]">{l}</th>)}</tr></thead>
    <tbody>{rows.map(({ c, d }) => <tr key={c.id}><th className={`text-left p-2 whitespace-nowrap ${c.id === mine ? 'underline decoration-4 decoration-sun underline-offset-4' : ''}`}><Link to={`/companies/${c.id}`} className="hover:underline">{brief(c)}</Link></th>{cols.map(([l, f, show, low]) => { const v = f(d), k = rank(v, rows.map((r) => f(r.d)), low); return <td key={l} className="num text-center font-semibold rounded-lg h-12" style={k === null ? { color: 'var(--muted)' } : { background: `color-mix(in srgb, var(--neel) ${Math.round(k * 88 + 8)}%, var(--card))`, color: k > 0.7 ? '#fff' : 'var(--ink)' }}>{k === null ? <span className="text-sm font-normal">No figure</span> : show(v)}</td> })}</tr>)}</tbody></table></div><p className="text-sm text-muted mt-3">Bolder colour means stronger among the companies shown. Low debt and quick payment count as strong. No figure means it was not found or cannot be measured, such as debt against owners’ money that has run out.</p></>
}
