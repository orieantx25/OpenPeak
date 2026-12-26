import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { brief, byId, startups } from './data.ts'
import { get } from './lib/finance.ts'
import type { Metric } from './lib/types.ts'
import { canMove, part, useScrub } from './motion.tsx'
import { Arrow, cr } from './ui.tsx'

/* A share price is the tip above the water. Scrolling dives under it, to what the company earned, spent and owes.
   The three bands cover areas in proportion to the real amounts. */
const C = byId('swiggy') ?? startups[0], Y = C.years.at(-1)!, NAME = brief(C)
const COSTS: Metric[] = ['materials', 'employeeCost', 'otherExpenses', 'depreciation', 'financeCosts']
const earned = get(Y, 'revenue') ?? 0, spent = COSTS.reduce((s, m) => s + (get(Y, m) ?? 0), 0), owed = get(Y, 'totalLiabilities') ?? 0, gap = spent - earned
const LAYERS = [
  { name: 'Earned', v: earned, fill: '#0b8a74', ink: '#ffffff', say: 'came in from customers.' },
  { name: 'Spent', v: spent, fill: '#d81e5b', ink: '#ffffff', say: gap > 0 ? `went out to run the business. That is ${cr(gap)} more than came in.` : `went out to run the business, which leaves ${cr(-gap)}.` },
  { name: 'Owes', v: owed, fill: '#ffb21f', ink: '#170f3d', say: 'is still owed to lenders, landlords, suppliers and others.' },
]
// Outline below the water in a box 0 to 1 wide, with depth from 0 at the surface to 1 at the bottom, then the tip above it.
type P = [number, number]
const LEFT: P[] = [[0.2, 0], [0.09, 0.1], [0, 0.27], [0.07, 0.44], [0.1, 0.6], [0.24, 0.76], [0.35, 0.9], [0.5, 1]], RIGHT: P[] = [[0.8, 0], [0.92, 0.11], [1, 0.31], [0.91, 0.47], [0.86, 0.64], [0.73, 0.8], [0.6, 0.93], [0.5, 1]]
const TIP: P[] = [[0.2, 0], [0.29, 0.34], [0.36, 0.46], [0.42, 0.83], [0.48, 1], [0.55, 0.77], [0.61, 0.55], [0.71, 0.38], [0.8, 0]], TIP_SHADE: P[] = [[0.48, 1], [0.55, 0.77], [0.61, 0.55], [0.71, 0.38], [0.8, 0], [0.57, 0], [0.52, 0.3], [0.57, 0.52], [0.49, 0.75]], SHADE: P[] = [[0.57, 0], [0.63, 0.16], [0.56, 0.36], [0.64, 0.56], [0.53, 0.78], [0.5, 1]]
const at = (side: P[], d: number) => { for (let i = 1; i < side.length; i++) { const [a, b] = [side[i - 1], side[i]]; if (d <= b[1]) return a[0] + ((d - a[1]) / (b[1] - a[1])) * (b[0] - a[0]) } return 0.5 }
/** Depths at which the area above reaches each running total. */
const CUTS = (() => { const N = 1500, rows = Array.from({ length: N }, (_, i) => at(RIGHT, (i + 0.5) / N) - at(LEFT, (i + 0.5) / N)), all = rows.reduce((a, b) => a + b, 0), whole = LAYERS.reduce((a, l) => a + l.v, 0); let k = 0, sum = 0, want = 0; const out = [0]; for (const l of LAYERS) { want += l.v / whole; while (k < N && sum / all < want - 1e-9) sum += rows[k++]; out.push(k / N) } out[LAYERS.length] = 1; return out })()
const MID = LAYERS.map((_, i) => (CUTS[i] + CUTS[i + 1]) / 2), DEPTH = 1.15, TALL = 0.4
const track = (keys: [number, number][], p: number) => { for (let i = 1; i < keys.length; i++) if (p <= keys[i][0]) return keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * part(p, keys[i - 1][0], keys[i][0]); return keys.at(-1)![1] }
const STEPS = [0, 0.23, 0.37, 0.53, 0.68, 0.84], stepOf = (p: number) => p > 0.13 && p < STEPS[1] ? -1 : STEPS.reduce((a, s, i) => (p >= s ? i : a), 0)
const rnd = (n: number) => { const x = Math.sin(n * 91.7) * 9631.17; return x - Math.floor(x) }

/** One frame. Everything follows from how far the reader has scrolled, p, from 0 to 1. */
export function BergFrame({ p, W, H }: { p: number; W: number; H: number }) {
  const id = useId(), small = W < 900, step = stepOf(p), eye = small ? 0.4 : 0.56, stop = (i: number) => Math.min(i ? 9 : 0.2, eye - MID[i] * DEPTH)
  const water = H * track([[0, small ? 0.6 : 0.74], [0.11, small ? 0.6 : 0.74], [0.3, 0.2], [0.36, 0.2], [0.42, stop(0)], [0.52, stop(0)], [0.57, stop(1)], [0.67, stop(1)], [0.72, stop(2)], [0.82, stop(2)], [0.92, small ? 0.24 : 0.34]], p), k = track([[0, 1], [0.82, 1], [0.92, small ? (H < 760 ? 0.3 : 0.36) : 0.54]], p)
  const cx = small ? W / 2 : Math.max(W * 0.7, W / 2 + 190), hw = Math.min(small ? W * 0.46 : W * 0.27, H * 0.6) * (0.25 + 0.75 * k) * (small ? 1 : 1.02), X = (u: number) => cx + (u - 0.5) * 2 * hw, D = (d: number) => water + d * DEPTH * H * k, U = (h: number) => water - h * TALL * H * k
  const down = (q: P[]) => q.map(([u, d]) => `${X(u).toFixed(1)},${D(d).toFixed(1)}`).join(' '), up = (q: P[]) => q.map(([u, h]) => `${X(u).toFixed(1)},${U(h).toFixed(1)}`).join(' ')
  const wave = (y: number, a: number) => `M-240 ${y}${Array.from({ length: Math.ceil(W / 120) + 5 }, (_, i) => `q30 ${i % 2 ? a : -a} 60 0t60 0`).join('')}V${Math.max(H, y) + 60}H-240Z`
  const last = step === 5, bx = small ? W * 0.135 : cx - hw * 1.32, boat = small ? 0.5 : 1
  const cloud = (x: number, y: number, s: number) => <path d="M0 0h150a22 22 0 0 0-8-43 34 34 0 0 0-62-12 26 26 0 0 0-46 16A20 20 0 0 0 0 0Z" fill="#fff7e6" opacity=".75" transform={`translate(${x} ${y}) scale(${s})`} />
  return <svg className="absolute inset-0 size-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width={W} height={H} fill="#ffb21f" />
    <circle cx={cx + hw * 0.55} cy={water - H * 0.3 * (0.4 + 0.6 * k)} r={Math.min(W * 0.3, H * 0.26) * (0.4 + 0.6 * k)} fill="#ffe3a1" />
    {cloud(small ? W * 0.02 : W * 0.4, water - H * (small ? 0.3 : 0.52) * k, small ? 0.5 : 0.9)}{cloud(W * (small ? 0.72 : 0.86), water - H * 0.46 * k, small ? 0.5 : 1.1)}
    <path className="swell" d={wave(water - 9, 9)} fill="#7f79f2" />
    <polygon points={up(TIP)} fill="#fff7e6" /><polygon points={up(TIP_SHADE)} fill="#170f3d" opacity=".16" />
    {/* Two people in a boat, one sure the price will rise and one sure it will fall. */}
    <g transform={`translate(${bx} ${water}) scale(${boat * (0.5 + 0.5 * k)})`}><g className="bob">
      <circle cx="-26" cy="-46" r="11" fill="#170f3d" /><path d="M-42 -12v-8a16 16 0 0 1 32 0v8Z" fill="#d81e5b" /><circle cx="26" cy="-46" r="11" fill="#170f3d" /><path d="M10 -12v-8a16 16 0 0 1 32 0v8Z" fill="#4a42d0" /><path d="M-78 -16H78L56 14H-56Z" fill="#170f3d" />
      <g transform="translate(-58 -100)"><path d="M-34 -28h68a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10H26l-4 16-16-16h-40a10 10 0 0 1-10-10v-26a10 10 0 0 1 10-10Z" fill="#fff7e6" /><path d="M0 9V-15M-10 -6 0 -17 10 -6" fill="none" stroke="#0a6b55" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></g>
      <g transform="translate(56 -112)"><path d="M-34 -28h68a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10H-8l-18 22 4-22h-12a10 10 0 0 1-10-10v-26a10 10 0 0 1 10-10Z" fill="#fff7e6" /><path d="M0 -17V7M-10 -2 0 9 10 -2" fill="none" stroke="#b8123f" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></g></g></g>
    <path className="swell slow" d={wave(water + 4, 8)} fill="#4a42d0" />
    {[[0.3, '#3a32b4'], [0.62, '#2a2389'], [0.92, '#1c1560']].map(([d, c]) => <path key={c} className="swell slow" d={wave(D(d as number), 16)} fill={c as string} />)}
    {Array.from({ length: 34 }, (_, i) => { const y = D(0.05 + rnd(i + 3) * 1.15); return y < H + 10 && <circle key={i} cx={rnd(i + 50) * W} cy={y} r={2 + rnd(i + 20) * 7 * (0.4 + 0.6 * k)} fill="none" stroke="#fff7e6" strokeWidth="1.5" opacity={0.18 + rnd(i + 9) * 0.25} /> })}
    <defs><clipPath id={id}><polygon points={down([...LEFT, ...[...RIGHT].reverse()])} /></clipPath></defs>
    <g clipPath={`url(#${id})`}>
      <rect x={cx - hw} y={water} width={hw * 2} height={D(1) - water + 2} fill="#cbc6ff" />
      {LAYERS.map((l, i) => <rect key={l.name} className="berg" x={cx - hw} width={hw * 2} y={D(CUTS[i])} height={D(CUTS[i + 1]) - D(CUTS[i]) + 1} fill={l.fill} style={{ opacity: step >= i + 2 ? 1 : 0 }} />)}
      <polygon points={down([...SHADE, ...[...RIGHT].reverse().slice(1)])} fill="#0b0428" opacity=".17" />
      {[1, 2].map((i) => <line key={i} x1={cx - hw} x2={cx + hw} y1={D(CUTS[i])} y2={D(CUTS[i])} stroke="#fff7e6" strokeWidth="3" />)}
    </g>
    {LAYERS.map((l, i) => { const room = D(CUTS[i + 1]) - D(CUTS[i]), wide = (at(RIGHT, MID[i]) - at(LEFT, MID[i])) * 2 * hw, size = Math.min(small ? 40 : 76, last ? wide * 0.17 : wide * 0.2, room * 0.34); return last && size * 0.72 < 9 ? null : <g key={l.name} className="berg" style={{ opacity: step >= i + 2 ? 1 : 0 }} textAnchor="middle" fill={l.ink} fontWeight="780">
      <text x={cx} y={D(MID[i]) + (last ? -2 : size * 0.34)} fontSize={last ? size * 0.72 : size} style={{ fontStretch: '82%' }}>{l.name}</text>{last && <text x={cx} y={D(MID[i]) + size * 0.8} fontSize={size * 0.82} style={{ fontStretch: '82%' }}>{cr(l.v)}</text>}</g> })}
    <g fill="#170f3d" fontWeight="780" style={{ fontStretch: '82%', opacity: water > H * 0.25 ? 1 : 0, transition: 'opacity .3s' }}><line x1={X(0.6)} x2={X(0.72)} y1={U(0.66)} y2={U(0.76)} stroke="#170f3d" strokeWidth="2.5" /><text x={X(0.74)} y={U(0.76) + 4} fontSize={small ? 17 : 26}>Share price</text></g>
  </svg>
}
const BIG = 'poster text-[2.1rem] leading-none sm:text-6xl lg:text-7xl', SMALL = 'text-lg sm:text-xl mt-4 max-w-[30ch]'
export function BergCaption({ i }: { i: number }) {
  if (i <= 0) return <><p className={`${BIG} max-w-[11ch]`}>A share price is only the tip.</p><p className={SMALL}>It tells you what people think of a company, and people disagree.</p></>
  if (i === 1) return <><p className={`${BIG} lg:max-w-[11ch]`}>The accounts are everything below.</p><p className={SMALL}>They tell you what really happened. This is {NAME} in {Y.fy}.</p></>
  if (i <= 4) { const l = LAYERS[i - 2]; return <><p className="poster text-[2.6rem] leading-none sm:text-7xl lg:text-8xl">{cr(l.v)}</p><p className="text-xl sm:text-2xl mt-4 max-w-[26ch]">{l.say}</p></> }
  return <><p className={`${BIG} lg:max-w-[11ch]`}>We turn accounts into pictures.</p><p className={SMALL}>Each colour is drawn to size, from {NAME}’s own report.</p><Link className="btn mt-6 pointer-events-auto" to={`/companies/${C.id}`}>Open {NAME} <Arrow /></Link></>
}
export const BERG_STORY = `A share price tells you what people think of a company. Its accounts tell you what really happened. In ${Y.fy}, ${NAME} earned ${cr(earned)} from customers, spent ${cr(spent)} and owed ${cr(owed)}. We turn accounts into pictures.`
export const BERG_OK = !!(earned && spent && owed)
export function Iceberg() {
  const moving = canMove(), [ref, p] = useScrub(300), stage = useRef<HTMLDivElement>(null), [[W, H], set] = useState([1440, 900])
  useEffect(() => { const el = stage.current; if (!el) return; const ro = new ResizeObserver(() => { if (el.clientWidth) set([el.clientWidth, el.clientHeight]) }); ro.observe(el); return () => ro.disconnect() }, [])
  if (!BERG_OK) return null
  const q = moving ? p : 1, i = stepOf(q), sky = i <= 0
  return <section ref={ref} aria-label="Why accounts matter" className={`relative ${moving ? 'h-[560svh]' : ''}`}><div ref={stage} className="on-colour sticky top-0 h-[100svh] min-h-[560px] overflow-hidden bg-[#ffb21f]">
    <BergFrame p={q} W={W} H={H} /><p className="sr-only">{BERG_STORY}</p>
    <div className={`absolute inset-x-4 bottom-4 lg:inset-x-0 lg:bottom-auto ${i === 5 ? 'lg:top-[45svh]' : 'lg:top-[27svh]'} pointer-events-none`}><div className="lg:max-w-[1240px] lg:mx-auto lg:px-10">
      <div key={i} aria-hidden={i < 5} className={`caption max-lg:rounded-[28px] max-lg:p-6 max-lg:bg-[#120a33] text-[#fff7e6] ${sky ? 'lg:text-[#170f3d]' : ''}`} style={{ visibility: i < 0 ? 'hidden' : undefined }}><BergCaption i={i} /></div></div></div>
  </div></section>
}
