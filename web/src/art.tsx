import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { brief, companies, RBI, STARTUP_INDIA } from './data.ts'
import { deriveAll, get, health, verdict, type N } from './lib/finance.ts'
import { quantile, type Outlook } from './lib/outlook.ts'
import { hundred, PARTS } from './lib/story.ts'
import type { Company } from './lib/types.ts'
import { canMove, useScrub, useSeen } from './motion.tsx'
import { usePhone } from './phone/use-phone.ts'
import { cr, fmt } from './ui.tsx'

/** Real pixel width, so type inside a drawing never shrinks with it. */
export function useWidth<T extends Element>(first = 1100) {
  const ref = useRef<T>(null), [w, set] = useState(first)
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return
    // No screen is narrower than this, so a smaller reading means the page is still being laid out.
    const read = () => { if (el.clientWidth >= 200) set(el.clientWidth) }, ro = new ResizeObserver(read), again = setTimeout(read, 400)
    read(); ro.observe(el); addEventListener('resize', read); return () => { ro.disconnect(); clearTimeout(again); removeEventListener('resize', read) }
  }, [])
  useSeen(ref)
  return [ref, w] as const
}
export const L = ({ x, y, children, size = 13, bold, end, mid, fill = 'var(--ink)', className, halo }: { x: number; y: number; children: React.ReactNode; size?: number; bold?: boolean; end?: boolean; mid?: boolean; fill?: string; className?: string; halo?: string }) =>
  <text x={x} y={y} {...(halo && { stroke: halo, strokeWidth: 4, strokeLinejoin: 'round', paintOrder: 'stroke' })} fontSize={size} fontWeight={bold ? 780 : 500} style={bold ? { fontStretch: '82%' } : undefined} textAnchor={end ? 'end' : mid ? 'middle' : 'start'} fill={fill} className={className}>{children}</text>

/* ---------- The range: every company is a mountain. Height is its health score, width follows its sales. ---------- */
export const peaks = (list: Company[]) => list.map((c) => { const ds = deriveAll(c), h = health(ds); return { c, d: ds.at(-1)!, h, v: verdict(ds) } }).filter((r) => r.h.score !== null).sort((a, b) => a.h.score! - b.h.score! || (b.d.revenue ?? 0) - (a.d.revenue ?? 0))
const jag = (s: string, k: number) => { let h = 7 + k * 131; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 9973; return (h % 100) / 100 }
/** The outline, shaded side and snow of one company's mountain. The shape always follows from its id. */
export function mountain(id: string, cx: number, hw: number, H: number, top: number) {
  const j = (k: number) => jag(id, k), ht = H - top
  const left = [[cx - hw, H], [cx - hw * (0.62 + j(1) * 0.08), H - ht * 0.3], [cx - hw * (0.36 + j(2) * 0.08), H - ht * (0.56 + j(3) * 0.08)], [cx - hw * 0.15, H - ht * (0.78 + j(4) * 0.05)]], right = [[cx + hw * (0.17 + j(5) * 0.05), H - ht * 0.8], [cx + hw * 0.42, H - ht * (0.48 + j(6) * 0.1)], [cx + hw * (0.7 + j(7) * 0.06), H - ht * 0.26], [cx + hw, H]]
  const pts = (p: number[][]) => p.map((q) => q.map((n) => n.toFixed(1)).join()).join(' '), sum = [cx, top]
  const spine = [[cx + hw * 0.1, H], [cx - hw * 0.04, H - ht * 0.3], [cx + hw * 0.09, H - ht * 0.55], [cx - hw * 0.02, H - ht * 0.8]]
  const at = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], l = at(sum, left[3], 0.72), rr = at(sum, right[0], 0.78), wide = rr[0] - l[0]
  const cap = [sum, rr, [l[0] + wide * 0.78, rr[1] - ht * 0.045], [l[0] + wide * 0.6, rr[1] + ht * 0.03], [l[0] + wide * 0.4, rr[1] - ht * 0.05], [l[0] + wide * 0.2, l[1] + ht * 0.02], l]
  return { all: pts([...left, sum, ...right]), shade: pts([sum, ...right, ...spine]), snow: pts(cap) }
}
export function Range({ list }: { list: Company[] }) {
  const rows = useMemo(() => peaks(list), [list]), big = Math.max(...rows.map((r) => r.d.revenue ?? 0))
  const [ref, W] = useWidth<HTMLDivElement>(), per = W < 760 ? 3 : rows.length > 14 ? Math.ceil(rows.length / 2) : rows.length, groups = Array.from({ length: Math.ceil(rows.length / per) }, (_, i) => rows.slice(i * per, i * per + per))
  const [on, setOn] = useState<string | null>(null), tall = W < 760 ? 150 : Math.min(per < rows.length ? 300 : 360, W * (per < rows.length ? 0.21 : 0.25)), head = W < 760 ? 58 : 76, H = tall + head
  const hot = rows.find((r) => r.c.id === on)
  return <div ref={ref} className="range relative" onMouseLeave={() => setOn(null)}>
    {groups.map((g, gi) => { const step = W / (W < 760 ? per : g.length), y = (s: number) => head + tall * (1 - s / 100)
      return <svg key={gi} width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block" role="group" aria-label="Companies as mountains. Taller means a higher health score.">
        {[45, 70].map((s) => <g key={s} opacity=".55"><line x1="0" x2={W} y1={y(s)} y2={y(s)} stroke="var(--on-sky)" strokeDasharray="2 7" />{W >= 1200 && gi === 0 && y(g[0].h.score!) - 30 - y(s) > 48 && <L x={14} y={y(s) - 7} fill="var(--on-sky)">{s === 45 ? 'Mixed from 45' : 'Strong from 70'}</L>}</g>)}
        {g.map((r, i) => ({ r, i })).sort((a, b) => b.r.h.score! - a.r.h.score!).map(({ r, i }) => {
          const cx = step * (i + 0.5), s = r.h.score!, top = y(s), hw = step * (0.52 + 0.43 * Math.pow((r.d.revenue ?? 0) / big, 0.4)), up = r.c.kind === 'startup', full = brief(r.c), cut = full.lastIndexOf(' '), name = W < 760 || cut < 0 || full.length * 7.8 < step - 4 ? [full] : [full.slice(0, cut), full.slice(cut + 1)]
          const m = mountain(r.c.id, cx, hw, H, top)
          return <Link key={r.c.id} to={`/companies/${r.c.id}`} className="peak-link" aria-label={`${r.c.short}, health ${s} of 100, ${r.h.band}`} onMouseEnter={() => setOn(r.c.id)}>
            <g className="peak" style={{ animationDelay: `${(gi * per + i) * 60}ms` }}><g className="hill"><polygon points={m.all} fill={up ? 'var(--rani)' : 'var(--hill)'} /><polygon points={m.shade} fill={up ? 'var(--rani-2)' : 'var(--hill-2)'} />{r.h.band === 'Strong' && <polygon points={m.snow} fill="var(--snow)" />}</g></g>
            <g className="late"><L x={cx} y={top - (W < 760 ? 26 : name.length > 1 ? 47 : 32)} size={W < 760 ? 26 : 38} bold mid fill="var(--on-sky)">{s}</L><L x={cx} y={top - 11} size={W < 760 ? 13 : 15} mid fill="var(--on-sky)">{name.at(-1)}</L>{name.length > 1 && <L x={cx} y={top - 27} size={15} mid fill="var(--on-sky)">{name[0]}</L>}</g></Link> })}
      </svg> })}
    {hot && W >= 760 && (() => { const i = rows.indexOf(hot), x = (W / rows.length) * (i + 0.5); return <div className="absolute z-20 w-72 bg-paper text-ink rounded-2xl p-4 text-sm pointer-events-none" style={{ bottom: 24, left: Math.min(W - 304, Math.max(16, i > rows.length / 2 ? x - 288 - 40 : x + 40)) }}><p className="poster text-xl">{hot.c.short}</p><p className="mt-1">{hot.v}</p><p className="mt-2 text-muted">{hot.d.fy} sales {cr(hot.d.revenue)}</p></div> })()}
  </div>
}

/* ---------- ₹100 from a customer, coin by coin ---------- */
export function Coins({ c, dark }: { c: Company; dark?: boolean }) {
  const h = hundred(c.years.at(-1)!), [ref, W] = useWidth<HTMLDivElement>(700)
  if (!h) return <p>One of the costs was not found, so this picture cannot be drawn.</p>
  const cols = W < 560 ? 10 : 20, s = W / cols, coins = h.parts.flatMap((n, i) => Array<number>(n).fill(i)), n = Math.max(100, coins.length), gap = coins.length > 100 ? 34 : 0, R = Math.ceil(n / cols), H = R * s + gap, edge = dark ? 'var(--on-night)' : 'var(--ink)'
  return <div className="grid lg:grid-cols-[1fr_19rem] gap-8 lg:gap-12 items-start"><div ref={ref} className="min-w-0">
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block" role="img" aria-label={`Of every ₹100 in sales: ${PARTS.map((p, i) => `${p} ₹${h.parts[i]}`).join(', ')}. ${h.kept >= 0 ? `₹${h.kept} is kept` : `It spends ₹${-h.kept} more than it earns`}.`}>
      {Array.from({ length: n }, (_, i) => { const x = (i % cols + 0.5) * s, y = (Math.floor(i / cols) + 0.5) * s + (i >= 100 ? gap : 0), k = coins[i], r = s * 0.42
        return k === undefined ? <g key={i}><circle cx={x} cy={y} r={r} fill={edge} /><text x={x} y={y} dy=".36em" textAnchor="middle" fontSize={s * 0.44} fontWeight="700" fill={dark ? 'var(--night)' : 'var(--paper)'}>₹</text></g> : <circle key={i} className="coin pop" style={{ '--i': (i % cols) / 3 + Math.floor(i / cols) } as React.CSSProperties} cx={x} cy={y} r={r} fill={`var(--c${k + 1})`} /> })}
      {gap > 0 && <g><line x1="0" x2={W} y1={(100 / cols) * s + 8} y2={(100 / cols) * s + 8} stroke={edge} strokeWidth="2" /><L x={0} y={(100 / cols) * s + 27} size={14} fill={edge}>{W < 560 ? 'Below this line, it is overspending' : 'Below this line, it is spending money customers did not bring in'}</L></g>}
    </svg></div>
    <dl className="grid gap-2">{PARTS.map((p, i) => <div key={p} className="flex items-center gap-3"><span className="size-4 rounded-full shrink-0" style={{ background: `var(--c${i + 1})` }} /><dt className="grow">{p}</dt><dd className="poster text-2xl">₹{h.parts[i]}</dd></div>)}
      <div className="flex items-center gap-3 border-t-2 border-current pt-3 mt-1"><span className="size-4 rounded-full shrink-0 bg-current" /><dt className="grow font-semibold">{h.kept >= 0 ? 'Kept, before tax' : 'Overspent'}</dt><dd className="poster text-4xl">₹{Math.abs(h.kept)}</dd></div></dl></div>
}

/** The same coins, spent one by one as the reader scrolls. Without motion it is the plain picture. */
export function CoinStory({ c, name }: { c: Company; name: string }) {
  const h = hundred(c.years.at(-1)!), n = h ? Math.max(100, h.total) : 100, [ref, p] = useScrub(n + 24), [stage, W] = useWidth<HTMLDivElement>(700), [tall] = useState(() => canMove() ? innerHeight : 0)
  if (!h) return <p className="mt-8">One of the costs was not found, so this picture cannot be drawn.</p>
  const said = h.kept >= 0 ? `${name} keeps ₹${h.kept} of every ₹100.` : `${name} spends ₹${h.total} for every ₹100 it earns.`
  if (!canMove()) return <div className="mt-10"><p className="poster text-3xl sm:text-4xl mb-8 max-w-[26ch]" role="status">{said}</p><Coins c={c} /></div>
  const small = W < 640, cols = small ? 14 : 20, gap = n > 100 ? 26 : 0, base = Math.ceil(100 / cols), R = base + Math.ceil((n - 100) / cols), s = Math.min(W / cols, (tall * (small ? 0.42 : 0.6) - gap) / R), coins = h.parts.flatMap((k, i) => Array<number>(k).fill(i))
  const spent = Math.min(n, Math.round(p * (n + 24)) - 6), now = spent <= 0 ? -1 : coins[Math.min(spent, coins.length) - 1], done = spent >= n, used = Math.max(0, Math.min(spent, h.total))
  const place = (i: number) => i < 100 ? [i % cols, Math.floor(i / cols), 0] : [(i - 100) % cols, base + Math.floor((i - 100) / cols), gap]
  return <div ref={ref} className="relative" style={{ height: `${n * 1.7 + 130}svh` }}><div className="sticky top-20 h-[calc(100svh-5rem)] flex flex-col justify-center gap-6 sm:gap-10 overflow-hidden">
    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-2 min-h-[8.5rem] sm:min-h-[9rem]"><p className="poster text-[2rem] leading-[1] sm:text-6xl max-w-[17ch]" role="status">{spent <= 0 ? `A customer pays ${name} ₹100.` : done ? said : now === undefined ? `₹${h.kept} is left.` : `${PARTS[now]} take${now === 1 || now === 0 || now === 2 ? '' : 's'} ₹${h.parts[now]}.`}</p>
      <p className="poster text-5xl sm:text-8xl num" aria-hidden="true">₹{Math.max(100, h.total) > 100 && used > 100 ? used - 100 : 100 - used}<span className="block text-base font-sans font-medium tracking-normal">{used > 100 ? 'over what customers paid' : 'left of ₹100'}</span></p></div>
    <div ref={stage}><svg width={W} height={R * s + gap} viewBox={`0 0 ${W} ${R * s + gap}`} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => { const [a, b, g] = place(i), x = (a + 0.5) * s, y = (b + 0.5) * s + g, k = coins[i], out = i < spent, extra = i >= 100; return extra && !out ? null : <circle key={i} className="coin" cx={x} cy={y} r={s * (out && k !== undefined ? 0.43 : 0.36)} fill={out && k !== undefined ? `var(--c${k + 1})` : 'var(--sun)'} /> })}
      {spent > 100 && <line x1="0" x2={cols * s} y1={base * s + gap / 2} y2={base * s + gap / 2} stroke="var(--ink)" strokeWidth="3" />}</svg></div>
    <ul className="flex flex-wrap gap-x-6 gap-y-1.5 text-sm sm:text-base">{PARTS.map((q, i) => <li key={q} className="transition-opacity duration-300" style={{ opacity: spent > 0 && coins.indexOf(i) < spent && h.parts[i] > 0 ? 1 : 0.28 }}><Key colour={`var(--c${i + 1})`}>{q} ₹{h.parts[i]}</Key></li>)}</ul></div></div>
}

/* ---------- The field: growth against margin ---------- */
/** Every company is drawn. Those in `list` are in full colour with their names; the rest stay faint, to show where the group sits. */
export function Field({ list }: { list: Company[] }) {
  const [ref, W] = useWidth<HTMLDivElement>(), H = W < 640 ? 560 : 780, m = { l: 8, r: 8, t: 16, b: 34 }
  const pts = useMemo(() => companies.map((c) => ({ c, d: deriveAll(c).at(-1)! })).filter((p) => p.d.growth !== null && p.d.ebitdaMargin !== null && p.d.revenue !== null).sort((a, b) => b.d.revenue! - a.d.revenue!), []), lit = new Set(list), named = pts.filter((p) => lit.has(p.c)), big = Math.max(...named.map((p) => p.d.revenue!))
  // A company growing far faster than the rest is held at the edge, with its growth written beside it, so the others stay readable.
  const cap = pts.some((p) => p.d.growth! > 80) ? 78 : Infinity, floor = -12, out = (p: { d: { growth: number | null } }) => p.d.growth! > cap || p.d.growth! < floor
  const x1 = Math.max(70, ...pts.map((p) => Math.min(p.d.growth!, cap) + 6)), x = (g: number) => m.l + ((Math.max(floor, Math.min(g, cap)) + 16) / (x1 + 16)) * (W - m.l - m.r), y0 = Math.min(-22, ...pts.map((p) => p.d.ebitdaMargin! - 6)), y1 = Math.max(50, ...pts.map((p) => p.d.ebitdaMargin! + 6)), y = (v: number) => m.t + ((y1 - v) / (y1 - y0)) * (H - m.t - m.b)
  const r = (v: number) => (W < 640 ? 28 : 62) * Math.sqrt(Math.min(1, v / big)) + 5, placed: number[][] = pts.map((p) => { const q = r(p.d.revenue!); return [x(p.d.growth!) - q, y(p.d.ebitdaMargin!) - q, x(p.d.growth!) + q, y(p.d.ebitdaMargin!) + q] })
  // The three fixed captions count as occupied, so company names keep clear of them.
  const ax = x(RBI.salesGrowth.all); placed.push([W - 240, m.t, W, m.t + 32], [W - 190, H - m.b - 36, W, H - m.b], [ax, H - m.b - 24, ax + 230, H - m.b])
  const ls = W < 640 ? 13 : 15, nm = (c: Company) => { const n = W < 640 ? c.short.split(' ')[0] : brief(c), p = pts.find((q) => q.c === c); return !p || !out(p) ? n : p.d.growth! > 0 ? `${n} +${Math.round(p.d.growth!)}% →` : `← ${n} −${Math.round(-p.d.growth!)}%` }, labels = named.map((p) => { const q = r(p.d.revenue!), px = x(p.d.growth!), py = y(p.d.ebitdaMargin!), w = nm(p.c).length * ls * 0.54, own = pts.indexOf(p)
    // Beside the bubble first, then further out in a ring. A name placed far away gets a line back to its bubble.
    const near = [[px + q + 7, py - 9], [px - q - 7 - w, py - 9], [px - w / 2, py - q - 24], [px - w / 2, py + q + 5]], ring = [22, 44, 70, 100].flatMap((g) => Array.from({ length: 16 }, (_, k) => { const t = (k / 16) * 2 * Math.PI, cx = px + Math.cos(t) * (q + g), cy = py + Math.sin(t) * (q + g); return [Math.cos(t) > 0.3 ? cx : Math.cos(t) < -0.3 ? cx - w : cx - w / 2, cy - 9] }))
    const tries = [...near, ...ring].map(([a, b], k) => ({ b: [a, b, a + w, b + 18], cost: k < 4 ? k * 0.02 : 0.15 + Math.floor((k - 4) / 16) * 0.12 }))
    const clash = (b: number[]) => (b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > H - m.b ? 9 : 0) + placed.reduce((n, o, i) => n + (b[0] - 3 < o[2] && b[2] + 3 > o[0] && b[1] < o[3] && b[3] > o[1] ? (i === own ? 0.5 : i >= pts.length ? 3 : lit.has(pts[i].c) ? 1 : 0.25) : 0), 0)
    const { b, n } = tries.map((t) => ({ ...t, n: clash(t.b) + t.cost })).sort((a, b) => a.n - b.n)[0]
    // A phone has no room for every name, so only those that fit close to their circle are written.
    if (W < 640 && n >= 0.4) return null
    placed.push(b); return b })
  return <figure><div ref={ref}><svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block" role="img" aria-label="Sales growth against operating margin. The same figures are in the list of companies.">
    <rect x={x(RBI.salesGrowth.all)} y={m.t} width={W - m.r - x(RBI.salesGrowth.all)} height={y(0) - m.t} fill="var(--sun)" opacity=".2" />
    <line x1={m.l} x2={W - m.r} y1={y(0)} y2={y(0)} stroke="var(--ink)" strokeWidth="2" /><line x1={x(RBI.salesGrowth.all)} x2={x(RBI.salesGrowth.all)} y1={m.t} y2={H - m.b} stroke="var(--ink)" strokeDasharray="3 6" />
    <L x={W - m.r - 8} y={m.t + 26} end bold size={W < 640 ? 17 : 22}>Growing and profitable</L><L x={W - m.r - 8} y={H - m.b - 12} end bold size={W < 640 ? 17 : 22}>Growing at a loss</L>
    {[0, 20, 40, 60].map((t) => <L key={t} x={x(t)} y={H - 12} mid fill="var(--muted)">{t}%</L>)}
    {[...pts].sort((a, b) => +lit.has(a.c) - +lit.has(b.c)).map((p) => <Link key={p.c.id} to={`/companies/${p.c.id}`} aria-label={`${p.c.short}: sales growth ${fmt(p.d.growth, '%')}, operating margin ${fmt(p.d.ebitdaMargin, '%')}`}><circle cx={x(p.d.growth!)} cy={y(p.d.ebitdaMargin!)} r={r(p.d.revenue!)} fill={p.c.kind === 'startup' ? 'var(--s3)' : 'var(--s1)'} className="pop" style={{ '--i': pts.indexOf(p) / 3 } as React.CSSProperties} fillOpacity={lit.has(p.c) ? 0.88 : 0.16} stroke="var(--paper)" strokeWidth="2"><title>{`${p.c.short}\nSales growth ${fmt(p.d.growth, '%')}\nOperating margin ${fmt(p.d.ebitdaMargin, '%')}\nSales ${cr(p.d.revenue)}`}</title></circle></Link>)}
    <L x={x(RBI.salesGrowth.all) + 8} y={H - m.b - 10} fill="var(--muted)" halo="var(--paper)">{W < 640 ? 'Average, ' : 'Average Indian company, '}{RBI.salesGrowth.all}%</L>
    {named.map((p, i) => { const at = labels[i]; return at && <g key={p.c.id} pointerEvents="none">{(() => { const [a, b, c, d] = at, cx = x(p.d.growth!), cy = y(p.d.ebitdaMargin!), nx = Math.min(c, Math.max(a, cx)), ny = Math.min(d, Math.max(b, cy)), far = Math.hypot(nx - cx, ny - cy); return far > r(p.d.revenue!) + 14 && <><line x1={cx} y1={cy} x2={nx} y2={ny} stroke="var(--ink)" strokeWidth="1.5" /><circle cx={cx} cy={cy} r="3" fill="var(--ink)" /></> })()}<L x={at[0]} y={at[1] + 14} size={ls} halo="var(--paper)">{nm(p.c)}</L></g> })}
  </svg></div><figcaption className="text-sm text-muted mt-3 flex flex-wrap gap-x-6 gap-y-1"><Key colour="var(--s1)">Established company</Key><Key colour="var(--s3)">Startup</Key><span>Right is faster sales growth. Up is a higher operating margin. Bigger circles have more sales. Faint circles are the other companies here.{named.some(out) && ' An arrow marks a change too big to fit.'}{labels.some((l) => !l) && ' Tap a circle to open that company.'}</span></figcaption></figure>
}
export const Key = ({ colour, children }: { colour: string; children: React.ReactNode }) => <span className="inline-flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: colour }} />{children}</span>

/* ---------- One company among the others, with the RBI average marked ---------- */
export function Strip({ c, title, values, avg, unit, lo, hi, note }: { c: Company; title: string; values: { c: Company; v: N }[]; avg: number; unit: string; lo: number; hi: number; note: string }) {
  const [ref, W] = useWidth<HTMLDivElement>(700), p = 16, x = (v: number) => p + ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * (W - 2 * p), me = values.find((q) => q.c.id === c.id)?.v ?? null
  const at = (px: number) => px > W * 0.72 ? { end: true } : px < W * 0.28 ? {} : { mid: true }, off = (v: number) => v > hi ? ' (off the scale)' : v < lo ? ' (off the scale)' : ''
  return <div className="border-t-2 border-ink pt-4 min-w-0"><h3 className="text-2xl">{title}</h3><div ref={ref} className="mt-2"><svg width={W} height="112" viewBox={`0 0 ${W} 112`} role="img" aria-label={`${c.short}: ${fmt(me, unit)}. Average Indian company: ${fmt(avg, unit)}.`}>
    <line x1={p} x2={W - p} y1="58" y2="58" stroke="var(--line)" strokeWidth="10" strokeLinecap="round" />
    {values.filter((q) => q.v !== null && q.c.id !== c.id).map((q) => <circle key={q.c.id} cx={x(q.v!)} cy="58" r="6" fill="var(--muted)" opacity=".55"><title>{`${q.c.short}: ${fmt(q.v, unit)}`}</title></circle>)}
    <line x1={x(avg)} x2={x(avg)} y1="40" y2="80" stroke="var(--ink)" strokeWidth="3" /><L x={x(avg)} y={100} {...at(x(avg))} size={14}>Average Indian company {fmt(avg, unit)}</L>
    {me !== null && <><circle className="pop" cx={x(me)} cy="58" r="13" fill={c.kind === 'startup' ? 'var(--s3)' : 'var(--s1)'} stroke="var(--paper)" strokeWidth="3" /><L x={x(me)} y={28} bold size={20} {...at(x(me))}>{brief(c)} {fmt(me, unit)}{off(me)}</L></>}
  </svg></div><p className="text-sm text-muted">{me === null ? `${c.short}: not available for this year. ` : ''}{note}</p></div>
}

/* ---------- The possible futures as dots ---------- */
const DOTS = 100
/** There are thousands of futures, so the picture draws a hundred: evenly spaced from the worst margin to the best, in the same split. */
function hundredOf(fs: Outlook['futures']) {
  if (fs.length <= DOTS) return fs
  const by = (xs: Outlook['futures'], n: number) => { const s = [...xs].sort((p, q) => p.margin[1] - q.margin[1]); return Array.from({ length: n }, (_, i) => s[Math.floor(((i + 0.5) / n) * s.length)]) }
  const yes = fs.filter((f) => f.covers), n = Math.round((yes.length / fs.length) * DOTS)
  return [...by(yes, n), ...by(fs.filter((f) => !f.covers), DOTS - n)]
}
export function Futures({ o, name }: { o: Outlook; name: string }) {
  const [ref, W] = useWidth<HTMLDivElement>(700), all = useMemo(() => hundredOf(o.futures), [o]), ms = all.map((f) => f.margin[1]), a = Math.min(...ms) - 0.5, b = Math.max(...ms) + 0.5, bins = W < 520 ? 14 : 26, stacks: number[] = Array(bins).fill(0)
  const wide = W - 8, x = (v: number) => 4 + ((v - a) / (b - a)) * wide, dots = [...all].sort((p, q) => +q.covers - +p.covers).map((f) => { const k = Math.min(bins - 1, Math.floor(((f.margin[1] - a) / (b - a)) * bins)); return { f, k, n: stacks[k]++ } }), s = Math.min((W - 8) / bins, 34, 330 / Math.max(...stacks)), H = Math.max(...stacks) * s + 40, base = H - 34
  return <figure><div ref={ref}><svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`In ${Math.round(o.covers * 100)} of 100 possible futures ${name} earns enough to pay its interest in ${o.years[1]}.`}>
    {dots.map(({ f, k, n }, i) => <circle key={i} className="drop" style={{ '--i': n + k / 3 } as React.CSSProperties} cx={4 + ((k + 0.5) / bins) * wide} cy={base - (n + 0.5) * s} r={s * 0.42} fill={f.covers ? 'var(--c2)' : 'none'} stroke={f.covers ? 'var(--c2)' : 'var(--s3)'} strokeWidth="2.5"><title>{`Margin ${fmt(f.margin[1], '%')}, sales ${cr(f.revenue[1])}`}</title></circle>)}
    <line x1="0" x2={W} y1={base + 2} y2={base + 2} stroke="var(--ink)" strokeWidth="2" />{[quantile(ms, 0), quantile(ms, 0.5), quantile(ms, 1)].map((v, i) => <L key={i} x={i === 0 ? 0 : i === 2 ? W : x(v)} y={H - 10} end={i === 2} mid={i === 1} fill="var(--muted)">{fmt(v, '%', 0)}{i === 1 ? ' margin' : ''}</L>)}
  </svg></div><figcaption className="text-sm text-muted mt-2 flex flex-wrap gap-x-6 gap-y-1"><Key colour="var(--c2)">Operating profit pays the interest</Key><span className="inline-flex items-center gap-2"><span className="size-3 rounded-full border-2" style={{ borderColor: 'var(--s3)' }} />It does not</span></figcaption></figure>
}

/** History as a solid line, then the middle half and the middle future. */
export function Fan({ labels, past, o, pick, unit }: { labels: string[]; past: number[]; o: Outlook; pick: 'revenue' | 'margin'; unit: 'cr' | '%' }) {
  const [ref, W] = useWidth<HTMLDivElement>(560), H = 260, all = [...labels, ...o.years], show = (v: number) => unit === 'cr' ? cr(v) : fmt(v, '%')
  const q = [0, 1].map((k) => [0.25, 0.5, 0.75].map((t) => quantile(o.futures.map((f) => f[pick][k]), t))), hi = Math.max(...past, ...q.flat()), lo = Math.min(0, ...past, ...q.flat()), x = (i: number) => 34 + (i / (all.length - 1)) * (W - 100), y = (v: number) => 34 + ((hi - v) / (hi - lo || 1)) * (H - 74), n = past.length, last = past[n - 1]
  const line = (p: [number, number][]) => p.map(([a, b]) => `${x(a)},${y(b)}`).join(' ')
  return <div ref={ref}><svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${labels[0]} ${show(past[0])}, ${labels[n - 1]} ${show(last)}. Half of futures put ${o.years[1]} between ${show(q[1][0])} and ${show(q[1][2])}.`}>
    <line x1="0" x2={W} y1={y(0)} y2={y(0)} stroke="var(--line)" strokeWidth="2" />
    <polygon points={line([[n - 1, last], [n, q[0][2]], [n + 1, q[1][2]], [n + 1, q[1][0]], [n, q[0][0]]])} fill="var(--sun)" opacity=".55" className="late-in" />
    <polyline points={line([[n - 1, last], [n, q[0][1]], [n + 1, q[1][1]]])} fill="none" stroke="var(--ink)" strokeWidth="2" strokeDasharray="4 6" /><polyline points={line(past.map((v, i) => [i, v]))} fill="none" stroke="var(--s1)" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" className="draw" pathLength="1" />
    {past.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="5" fill="var(--s1)" stroke="var(--card)" strokeWidth="2" />)}
    {[[0, past[0]], [n - 1, last], [n + 1, q[1][1]]].map(([i, v]) => <L key={i} x={x(i)} y={y(v) - 13} mid bold size={15} halo="var(--card)">{unit === 'cr' ? `₹${Math.round(v).toLocaleString('en-IN')}` : fmt(v, '%', 0)}</L>)}
    {all.map((l, i) => <L key={l} x={x(i)} y={H - 8} mid fill="var(--muted)">{l}</L>)}</svg></div>
}

/* ---------- Startups recognised, by state ---------- */
export function States() {
  const top = STARTUP_INDIA.states as [string, number][], max = top[0][1], ref = useRef<HTMLOListElement>(null), phone = usePhone(); useSeen(ref)
  return <ol ref={ref} className="grid gap-1.5">{top.map(([s, n], i) => <li key={s} className="flex items-center h-10 sm:h-11"><span className="widen h-full rounded-r-xl shrink-0 flex items-center px-3 text-white font-semibold whitespace-nowrap" style={{ '--i': i, width: `${(n / max) * (phone ? 76 : 82)}%`, background: i < 5 ? 'var(--rani)' : 'var(--neel)' } as React.CSSProperties}>{n / max > 0.34 && s}</span><span className="pl-3 num font-semibold whitespace-nowrap">{n / max <= 0.34 && `${s} `}{n.toLocaleString('en-IN')}+</span></li>)}</ol>
}

/** Sales by year as a ridge along the bottom of a company's header. */
export function Ridge({ c }: { c: Company }) {
  const [ref, W] = useWidth<HTMLDivElement>(), H = W < 640 ? 170 : 230, v = c.years.map((y) => get(y, 'revenue')); if (v.some((q) => q === null) || v.length < 2) return <div ref={ref} />
  const xs = v as number[], max = Math.max(...xs), pad = Math.max(20, (W - 1240) / 2 + Math.min(40, W * 0.04)), x = (i: number) => pad + 30 + (i / (xs.length - 1)) * (W - 2 * pad - 60), y = (q: number) => H - (q / max) * (H - 78) - 18
  return <div ref={ref}><svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block" role="img" aria-label={`Sales: ${c.years.map((q, i) => `${q.fy} ${cr(xs[i])}`).join(', ')}`}>
    <polygon points={`0,${H} 0,${y(xs[0]) + 14} ${xs.map((q, i) => `${x(i)},${y(q)}`).join(' ')} ${W},${y(xs.at(-1)!) + 8} ${W},${H}`} fill="#fff" opacity=".17" />
    <polyline points={xs.map((q, i) => `${x(i)},${y(q)}`).join(' ')} fill="none" stroke="var(--sun)" strokeWidth="4" strokeLinejoin="round" className="draw" pathLength="1" />
    {xs.map((q, i) => <g key={i}><circle cx={x(i)} cy={y(q)} r="6" fill="var(--sun)" /><L x={x(i)} y={y(q) - 18} mid bold size={W < 640 ? 15 : 20} fill="#fff">₹{Math.round(q).toLocaleString('en-IN')}</L><L x={x(i)} y={H - 10} mid fill="#fff">{c.years[i].fy}</L></g>)}</svg></div>
}

/* ---------- Poster art for page headers. Decoration only: it carries no data. ---------- */
const S = 'var(--sun)', N = '#170f3d', B = '#4a42d0', B2 = '#332b9f', R = '#d81e5b', R2 = '#a40f41', C = '#fff7e6'
const Mount = ({ x, h, w, a, b, snow }: { x: number; h: number; w: number; a: string; b: string; snow?: boolean }) => { const t = 400 - h; return <><polygon points={`${x - w},400 ${x - w * 0.55},${400 - h * 0.42} ${x - w * 0.2},${400 - h * 0.76} ${x},${t} ${x + w * 0.24},${400 - h * 0.74} ${x + w * 0.5},${400 - h * 0.46} ${x + w},400`} fill={a} /><polygon points={`${x},${t} ${x + w * 0.24},${400 - h * 0.74} ${x + w * 0.5},${400 - h * 0.46} ${x + w},400 ${x + w * 0.1},400 ${x - w * 0.05},${400 - h * 0.35} ${x + w * 0.08},${400 - h * 0.66}`} fill={b} />{snow && <polygon points={`${x},${t} ${x + w * 0.17},${400 - h * 0.82} ${x + w * 0.07},${400 - h * 0.86} ${x},${400 - h * 0.78} ${x - w * 0.07},${400 - h * 0.87} ${x - w * 0.16},${400 - h * 0.81}`} fill={C} />}</> }
export type Art = 'range' | 'dawn' | 'paths' | 'valley' | 'slabs' | 'rings' | 'contours'
export function Poster({ kind, tile, className }: { kind: Art; tile?: boolean; className?: string }) {
  return <svg viewBox="0 0 520 400" className={className ?? (tile ? 'absolute bottom-0 right-0 w-[64%] h-[52%] max-w-[420px] transition-transform duration-500 origin-bottom-right group-hover:scale-110' : 'poster-art absolute bottom-0 right-0 h-full w-[46%] max-w-[760px] hidden lg:block')} preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
    {kind === 'range' && <><circle cx="330" cy="130" r="96" fill={C} opacity=".6" /><Mount x={150} h={210} w={150} a={R} b={R2} /><Mount x={420} h={250} w={170} a={R} b={R2} snow /><Mount x={280} h={330} w={190} a={B} b={B2} snow /></>}
    {kind === 'dawn' && <>{[250, 200, 150].map((r, i) => <circle key={r} cx="300" cy="330" r={r} fill={S} opacity={[0.22, 0.4, 1][i]} />)}<Mount x={90} h={90} w={80} a={N} b="#0b0626" /><Mount x={210} h={150} w={100} a={N} b="#0b0626" /><Mount x={330} h={220} w={120} a={N} b="#0b0626" snow /><Mount x={455} h={310} w={140} a={N} b="#0b0626" snow /></>}
    {kind === 'paths' && <>{[40, 95, 150, 205, 260, 315, 365].map((y, i) => <g key={y}><path d={`M20 230 C 190 230, 260 ${y}, 470 ${y}`} fill="none" stroke={i < 5 ? S : C} strokeWidth="7" opacity={i < 5 ? 1 : 0.55} /><circle cx="480" cy={y} r="17" fill={i < 5 ? S : 'none'} stroke={i < 5 ? S : C} strokeWidth="6" opacity={i < 5 ? 1 : 0.7} /></g>)}<circle cx="24" cy="230" r="24" fill={C} /></>}
    {kind === 'valley' && <><circle cx="440" cy="86" r="62" fill={S} /><path d="M0 120 90 170 150 290 215 345 270 322 330 230 385 205 440 86" fill="none" stroke={C} strokeWidth="11" strokeLinejoin="round" /><circle cx="215" cy="345" r="17" fill={R} stroke={C} strokeWidth="6" /></>}
    {kind === 'slabs' && <>{[[60, 70, B], [170, 130, B], [280, 200, B], [390, 290, B]].map(([x, h, c], i) => <g key={i}><rect x={x as number} y={400 - (h as number) - [180, 140, 95, 40][i]} width="92" height={h as number} fill={c as string} /><rect x={x as number} y={400 - [180, 140, 95, 40][i]} width="92" height={[180, 140, 95, 40][i]} fill={R} /></g>)}</>}
    {kind === 'rings' && <><circle cx="190" cy="235" r="140" fill={B} /><circle cx="375" cy="170" r="115" fill={R} /><path d="M295.4 87.4A140 140 0 0 1 303.3 317.1 115 115 0 0 1 295.4 87.4Z" fill={N} /><circle cx="470" cy="325" r="52" fill={N} /><circle cx="60" cy="90" r="34" fill={C} /></>}
    {kind === 'contours' && <>{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${60 + i * 24} 400C${50 + i * 25} ${250 + i * 9} ${130 + i * 17} ${60 + i * 22} ${285 + i * 4} ${50 + i * 24}S${500 - i * 13} ${190 + i * 14} ${520 - i * 20} 400`} fill={i === 8 ? S : 'none'} stroke={S} strokeWidth="4" opacity={0.35 + i * 0.08} />)}</>}
  </svg>
}
