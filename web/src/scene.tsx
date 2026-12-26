import { memo, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { brief, byId, companies } from './data.ts'
import { hundred, PARTS } from './lib/story.ts'
import { canMove, clamp, part, useScrub } from './motion.tsx'
import { Arrow } from './ui.tsx'

/* The front page opens on one mountain at night. Scrolling brings up the sun, then colours the mountain in, cost by cost.
   Each colour covers the same share of the mountain as that cost takes of ₹100, so what is left at the top is the profit. */
const C = byId('v-mart') ?? companies.find((c) => (hundred(c.years.at(-1)!)?.kept ?? 0) > 3)!, Y = C.years.at(-1)!, H100 = hundred(Y)!, NAME = brief(C).replace(' Retail', '')
const ORDER = [0, 2, 1, 3, 4], BANDS = [...ORDER.map((i) => ({ name: PARTS[i], n: H100.parts[i], fill: ['#4a42d0', '#0b8a74', '#cf7c00', '#d81e5b', '#1b86c9'][i], ink: i === 2 ? '#170f3d' : '#fff' })), { name: 'Kept', n: H100.kept, fill: '#fff7e6', ink: '#170f3d' }].filter((b) => b.n > 0)
const SAY: Record<string, string> = { 'Goods and materials': 'goes on the clothes it sells.', 'Other running costs': 'keeps the shops running.', People: 'pays the people.', 'Wear of equipment': 'covers wear on shops and fittings.', Interest: 'goes to lenders and landlords as interest.' }
// Outline of the mountain in a box 0 to 1 wide and 0 to 1 tall, base first, then up the left side and down the right.
const LEFT = [[0, 0], [0.13, 0.17], [0.2, 0.34], [0.31, 0.47], [0.36, 0.67], [0.45, 0.83]], TOP = [0.5, 1], RIGHT = [[0.57, 0.85], [0.61, 0.69], [0.71, 0.53], [0.77, 0.31], [0.9, 0.15], [1, 0]], SPINE = [[0.5, 1], [0.53, 0.86], [0.47, 0.7], [0.56, 0.5], [0.49, 0.3], [0.58, 0]]
const at = (side: number[][], h: number) => { for (let i = 1; i < side.length; i++) { const [a, b] = [side[i - 1], side[i]], lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]); if (h >= lo && h <= hi) return a[0] + ((h - a[1]) / (b[1] - a[1])) * (b[0] - a[0]) } return 0.5 }
const wide = (h: number) => at([TOP, ...RIGHT], h) - at([...LEFT, TOP], h)
/** Heights at which the area below reaches each running total. */
const CUTS = (() => { const N = 2000, rows = Array.from({ length: N }, (_, i) => wide((i + 0.5) / N)), all = rows.reduce((a, b) => a + b, 0), whole = BANDS.reduce((a, b) => a + b.n, 0); let k = 0, sum = 0, want = 0; const out = [0]; for (const b of BANDS) { want += b.n / whole; while (k < N && sum / all < want - 1e-9) sum += rows[k++]; out.push(k / N) } out[out.length - 1] = 1; return out })()
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), blend = (stops: [number, string][], t: number) => { let i = 1; while (i < stops.length - 1 && t > stops[i][0]) i++; const [a, ca] = stops[i - 1], [b, cb] = stops[i], k = clamp((t - a) / (b - a)), x = hex(ca), y = hex(cb); return `rgb(${x.map((v, j) => Math.round(v + (y[j] - v) * k)).join()})` }
const SKY: [number, string][] = [[0, '#120a33'], [0.3, '#47206f'], [0.55, '#b92a62'], [0.78, '#f1743a'], [1, '#ffb21f']]
const LAYERS = [{ y: 0.42, far: 0.05, night: '#241a5e', dawn: '#8d2f78', day: '#ff9a35', n: 9, j: 0.16, seed: 3 }, { y: 0.3, far: 0.12, night: '#1d1450', dawn: '#872461', day: '#f3683f', n: 7, j: 0.17, seed: 8 }, { y: 0.17, far: 0.22, night: '#160e41', dawn: '#56134d', day: '#c42a5f', n: 6, j: 0.12, seed: 5 }]
const rnd = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) }
const Stars = memo(({ W, H }: { W: number; H: number }) => <>{Array.from({ length: 70 }, (_, i) => <circle key={i} className={i % 5 ? undefined : 'twinkle'} style={{ animationDelay: `${(i % 9) * 0.45}s` }} cx={rnd(i + 1) * W} cy={(W < 900 ? 100 : 72) + rnd(i + 200) * H * 0.55} r={0.8 + rnd(i + 90) * 1.5} fill="#fff7e6" opacity={0.35 + rnd(i + 40) * 0.6} />)}</>)

/** One frame of the opening. Everything on it follows from how far the reader has scrolled, p, from 0 to 1. */
export function PeakFrame({ p, W, H }: { p: number; W: number; H: number }) {
  const mask = useId(), small = W < 900, sun = part(p, 0.02, 0.34), near = part(p, 0.06, 0.38), step = Math.floor((p - 0.44) / 0.075), shown = clamp(step + 1 > 0 ? 1 : 0) * Math.min(BANDS.length, step + 1)
  const cx = small ? W / 2 : Math.max(W * 0.69, W / 2 + 190), hw = Math.min(small ? W * 0.46 : W * 0.29, H * 0.62) * (0.86 + near * 0.14), tall = H * (small ? 0.23 + near * 0.31 : 0.56 + near * 0.24), X = (u: number) => cx + (u - 0.5) * 2 * hw, V = (h: number) => H - h * tall + 2
  const pts = (q: number[][]) => q.map(([u, h]) => `${X(u).toFixed(1)},${V(h).toFixed(1)}`).join(' ')
  const ridges = useMemo(() => LAYERS.map((l) => Array.from({ length: l.n * 2 + 1 }, (_, i) => [(i / (l.n * 2)) * 1.1 - 0.05, (i % 2 ? 1 : 0.45) * l.y + (rnd(i + l.seed * 11) - 0.5) * l.j])), [])
  const quiet = canMove() ? 1 : 0, dim = 1 - part(p, 0.3, 0.44)
  // Thin layers near the top get their names beside the mountain, spaced so they never touch.
  let last = 1e9; const gap = small ? 21 : 34
  return <svg className="absolute inset-0 size-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width={W} height={H} fill={blend(SKY, sun)} />
    <g opacity={1 - clamp(sun * 2.2)}><Stars W={W} H={H} /></g>
    <circle cx={cx + (small ? W * 0.16 : hw * 0.42)} cy={H * (1.12 - sun * (small ? 0.66 : 0.8))} r={Math.min(W * 0.36, H * 0.32)} fill="#ffe3a1" />
    {LAYERS.map((l, i) => <polygon key={i} fill={blend([[0, l.night], [0.5, l.dawn], [1, l.day]], sun)} transform={`translate(0 ${(near * H * (l.far + l.y)).toFixed(1)})`} opacity={dim} points={`0,${H} ${ridges[i].map(([u, h]) => `${(u * W).toFixed(0)},${(H - h * H).toFixed(0)}`).join(' ')} ${W},${H}`} />)}
    <defs><clipPath id={mask}><polygon points={pts([...LEFT, TOP, ...RIGHT])} /></clipPath></defs>
    <g clipPath={`url(#${mask})`}>
      <rect x={cx - hw} y={H - tall} width={hw * 2} height={tall + 4} fill={blend([[0, '#3a30a8'], [1, '#4a42d0']], sun)} />
      {BANDS.map((b, i) => { const lit = i < shown || b.name === 'Kept', y1 = V(CUTS[i]), y2 = V(CUTS[i + 1]); return <rect key={b.name} className="band" x={cx - hw} width={hw * 2} y={y2} height={y1 - y2} fill={b.fill} style={{ transform: lit ? 'none' : 'scaleY(0)' }} /> })}
      <polygon points={pts([...SPINE, ...[...RIGHT].reverse()])} fill="#0b0428" opacity={0.3 - sun * 0.13} />
      {BANDS.slice(1).map((b, i) => <line key={b.name} x1={cx - hw} x2={cx + hw} y1={V(CUTS[i + 1])} y2={V(CUTS[i + 1])} stroke="#ffb21f" strokeWidth="3" opacity={i + 1 <= shown && shown > 0 ? 1 : 0} />)}
    </g>
    {BANDS.map((b, i) => { const mid = (CUTS[i] + CUTS[i + 1]) / 2, y = V(mid), room = V(CUTS[i]) - V(CUTS[i + 1]), on = i < shown, inside = i === 0; let ly = y
      if (!inside) { ly = Math.min(y, last - gap); last = ly }
      return <g key={b.name} style={{ opacity: on ? 1 : 0, transition: quiet ? 'opacity .35s .1s' : undefined }} fontWeight="780">
        {inside ? <><text x={cx} y={y + 8} textAnchor="middle" fill={b.ink} fontSize={small ? 40 : Math.min(84, room * 0.36)} style={{ fontStretch: '82%' }}>₹{b.n}</text><text x={cx} y={y + (small ? 32 : 42)} textAnchor="middle" fill={b.ink} fontSize={small ? 14 : 18} fontWeight="600">{b.name}</text></>
          : <><polyline points={`${X(at([TOP, ...RIGHT], mid)) + 4},${y} ${X(at([TOP, ...RIGHT], mid)) + 16},${ly} ${X(at([TOP, ...RIGHT], mid)) + 24},${ly}`} fill="none" stroke="#170f3d" strokeWidth="2" /><text x={X(at([TOP, ...RIGHT], mid)) + 30} y={ly + 6} fill="#170f3d" fontSize={small ? 15 : 24} style={{ fontStretch: '82%' }}>₹{b.n} <tspan fontSize={small ? 12 : 16} fontWeight="600">{small ? b.name.split(' ')[0] : b.name}</tspan></text></>}</g> })}
  </svg>
}
const Hero = ({ facts }: { facts: string }) => <><h1 className="text-[clamp(3.1rem,6.6vw,7rem)] leading-[.92] max-w-[11ch]">See what holds a business up.</h1>
  <p className="text-lg sm:text-xl mt-6 max-w-[36ch]">We read the annual reports of Indian companies and startups, and show you their health, their weak spots and what could fix them.</p>
  <div className="flex flex-wrap gap-3 mt-8"><Link className="btn bg-sun! text-onsun border-sun!" to="/overview">Open the app <Arrow /></Link><Link className="btn" to="/companies">See the companies</Link></div><p className="text-sm mt-6 opacity-80">{facts}</p></>
export function PeakCaption({ i }: { i: number }) {
  if (i < 0) return <><p className="poster text-[2.2rem] leading-none sm:text-6xl lg:text-7xl max-w-[12ch]">This is ₹100 spent at {NAME}.</p><p className="text-lg sm:text-xl mt-4 max-w-[30ch]">{NAME} sells low-priced fashion across India. Watch where the money goes.</p></>
  const b = BANDS[Math.min(i, BANDS.length - 1)], left = 100 - BANDS.slice(0, i + 1).filter((x) => x.name !== 'Kept').reduce((a, x) => a + x.n, 0)
  if (b.name === 'Kept') return <><p className="poster text-[2.2rem] leading-none sm:text-6xl lg:text-7xl max-w-[11ch]">Only the snow is profit: ₹{b.n}.</p><p className="text-lg sm:text-xl mt-4 max-w-[32ch]">Before tax, in {Y.fy}. One bad season could melt it. Every company here has this picture.</p></>
  return <><p className="poster text-[4.6rem] leading-[.85] sm:text-[8rem] lg:text-[10rem]">₹{b.n}</p><p className="poster text-[1.7rem] sm:text-5xl max-w-[14ch] mt-2">{SAY[b.name]}</p><p className="text-lg sm:text-xl mt-4">₹{left} left.</p></>
}
export function useBox() {
  const ref = useRef<HTMLDivElement>(null), [box, set] = useState([1440, 900])
  useEffect(() => { const el = ref.current; if (!el) return; const ro = new ResizeObserver(() => { if (el.clientWidth) set([el.clientWidth, el.clientHeight]) }); ro.observe(el); return () => ro.disconnect() }, [])
  return [ref, box] as const
}
export const PEAK_STEPS = BANDS.length
export const PEAK_STORY = `Of every ₹100 spent at ${C.short} in ${Y.fy}: ${BANDS.map((b) => `₹${b.n} ${b.name === 'Kept' ? 'is kept before tax' : `goes on ${b.name.toLowerCase()}`}`).join(', ')}.`
export function Opening({ facts }: { facts: string }) {
  const moving = canMove(), [ref, p] = useScrub(260), [stage, [W, H]] = useBox(), [end, [W2, H2]] = useBox(), i = Math.floor((p - 0.44) / 0.075), scene = p > 0.3
  const hero = <div className="wrap relative w-full pt-28 lg:pt-20 text-[#fff7e6]" style={{ opacity: 1 - part(p, 0.05, 0.17), transform: `translateY(${-part(p, 0.03, 0.2) * (W < 900 ? 24 : 90)}px)`, visibility: p > 0.18 ? 'hidden' : undefined }}><Hero facts={facts} /></div>
  if (!moving) return <><div ref={stage} className="on-colour relative overflow-hidden min-h-[100svh] -mt-20 flex items-start lg:items-center bg-[#120a33]"><PeakFrame p={0} W={W} H={H} />{hero}</div>
    <div ref={end} className="on-colour relative overflow-hidden min-h-[100svh] flex items-start lg:items-center pt-16 lg:pt-0 text-[#170f3d] bg-[#ffb21f]"><PeakFrame p={1} W={W2} H={H2} /><div className="wrap relative w-full"><PeakCaption i={BANDS.length} /></div></div><p className="sr-only">{PEAK_STORY}</p></>
  return <div ref={ref} className="relative h-[620svh] -mt-20"><div ref={stage} className="on-colour sticky top-0 h-[100svh] overflow-hidden flex items-start lg:items-center">
    <PeakFrame p={p} W={W} H={H} />{hero}
    <div className="wrap absolute inset-x-0 top-28 lg:top-[31svh] text-[#170f3d] pointer-events-none" aria-hidden="true"><div key={scene ? Math.min(i, BANDS.length - 1) : 'none'} className="caption" style={{ visibility: scene ? undefined : 'hidden' }}><PeakCaption i={Math.max(-1, i)} /></div></div>
    {p < 0.02 && <div className="[@media(max-height:680px)]:hidden absolute bottom-5 inset-x-0 text-[#fff7e6]" aria-hidden="true"><p className="wrap text-sm font-semibold hint">Scroll to open the mountain</p></div>}
    <p className="sr-only">{PEAK_STORY}</p></div></div>
}
