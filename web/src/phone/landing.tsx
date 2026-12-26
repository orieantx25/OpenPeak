import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { metas } from 'virtual:articles'
import { Futures, Poster, type Art } from '../art.tsx'
import { FIGURES, brief, byId, companies, look, startups } from '../data.ts'
import { BERG_OK, BERG_STORY, BergCaption, BergFrame } from '../iceberg.tsx'
import { baseOf, defaults, simulate } from '../lib/simulate.ts'
import { deriveAll } from '../lib/finance.ts'
import { canMove, clamp, Seen } from '../motion.tsx'
import { ASK, Peak, proof, ranked, shown, WHO } from '../pages/landing.tsx'
import { PEAK_STEPS, PEAK_STORY, PeakCaption, PeakFrame, useBox } from '../scene.tsx'
import { Arrow, cr, word } from '../ui.tsx'
import { Cards, Chevron, Dial, Fold, Part, Slab, Story } from './kit.tsx'
import { Read } from './reads.tsx'

/** The sun comes up once, by itself, as the page opens. */
function Cover() {
  const [stage, [W, H]] = useBox(), [p, set] = useState(() => canMove() ? 0 : 0.19)
  useEffect(() => { if (!canMove()) return; let f = 0, t0 = 0; const tick = (t: number) => { t0 ||= t; const k = clamp((t - t0 - 250) / 2600); set(0.19 * (1 - Math.pow(1 - k, 3))); if (k < 1) f = requestAnimationFrame(tick) }; f = requestAnimationFrame(tick); return () => cancelAnimationFrame(f) }, [])
  return <section ref={stage} className="on-colour relative overflow-hidden bg-[#170f3d] text-[#fff7e6] h-[calc(100svh-var(--bar)+26px)] min-h-[600px] max-h-[900px]"><PeakFrame p={p} W={W} H={H} />
    <div className="relative px-5 pt-[calc(80px+env(safe-area-inset-top))] max-w-xl"><h1 className="text-[clamp(2.7rem,13vw,3.6rem)] leading-[.92]">See what holds a business up.</h1><p className="text-[1.08rem] leading-snug mt-4 max-w-[32ch]">We read the annual reports of Indian companies and startups, and show you their health and what could fix them.</p>
      <div className="flex gap-2.5 mt-6"><Link className="press inline-flex items-center gap-2.5 min-h-13 px-6 rounded-full bg-[#ffb21f] text-[#170f3d] font-semibold" to="/overview">Open the app <Arrow /></Link></div></div></section>
}

// Where each part of a story sits on the drawing's own timeline. A swipe moves smoothly between them.
const along = (stops: number[], t: number) => { const i = Math.min(stops.length - 2, Math.floor(t)), k = t - i, e = k * k * (3 - 2 * k); return stops[i] + (stops[i + 1] - stops[i]) * e }
const PEAK_STOPS = Array.from({ length: PEAK_STEPS + 1 }, (_, i) => i ? 0.44 + 0.075 * (i - 0.5) : 0.4), BERG_STOPS = [0, 0.33, 0.47, 0.62, 0.77, 1]

function Rescue() {
  const c = byId('vodafone-idea') ?? ranked.at(-1)!.c, b = baseOf(c), [price, setPrice] = useState(10), [swap, setSwap] = useState(20); if (!b) return null
  const a = defaults(b, deriveAll(c).at(-1)!.growth), idle = simulate(b, a), run = simulate(b, { ...a, price, newEquity: (b.debt * swap) / 100 }), end = run[4].netProfit, won = end > 0
  const top = Math.max(3000, ...run.map((y) => y.netProfit)), low = Math.min(...idle.map((y) => y.netProfit)), y = (v: number) => 12 + ((top - v) / (top - low)) * 150, x = (i: number) => 30 + i * 70
  return <Slab colour="on-colour bg-neel text-white"><h2 className="text-[2.3rem]">Now try to rescue {brief(c)}</h2><p className="mt-3">It earns well from its network, but interest and wear eat all of it.</p>
    <p className="poster text-[1.9rem] mt-7 min-h-[2.1em]" role="status">{won ? <>It works: <span className="text-sun">{cr(end).replace(' ', '\u00a0')}</span> of profit in year five.</> : <>Still losing <span className="text-sun">{cr(-end).replace(' ', '\u00a0')}</span> in year five.</>}</p>
    <svg viewBox="0 0 340 196" className="w-full mt-3" role="img" aria-label={`Net profit by year. With your changes, year five is ${cr(end)}. With no change it is ${cr(idle[4].netProfit)}.`}><line x1="0" x2="340" y1={y(0)} y2={y(0)} stroke="#fff" strokeWidth="1.5" opacity=".6" />
      {run.map((q, i) => { const v = q.netProfit, z = idle[i].netProfit; return <g key={i}><rect x={x(i) - 25} width="50" y={Math.min(y(z), y(0))} height={Math.abs(y(z) - y(0))} rx="7" fill="none" stroke="#fff" strokeWidth="1.5" strokeDasharray="3 5" opacity=".7" /><rect x={x(i) - 25} width="50" y={Math.min(y(v), y(0))} height={Math.max(4, Math.abs(y(v) - y(0)))} rx="7" fill={v > 0 ? '#ffb21f' : '#d81e5b'} style={{ transition: 'all .25s' }} /><text x={x(i)} y="190" textAnchor="middle" fill="#fff" fontSize="13">Year {i + 1}</text></g> })}</svg>
    <p className="text-sm mt-1 opacity-85">Dotted boxes show the losses if nothing changes.</p>
    <div className="mt-5 [&_*]:border-onnight/25"><Dial label="Raise prices once by" value={price} set={setPrice} min={0} max={40} unit="%" /><Dial label="Turn debt into shares" value={swap} set={setSwap} min={0} max={80} unit="%" /></div>
    <p className="text-sm mt-3 opacity-85">A simple model, not a forecast. It assumes customers stay after a price rise and costs grow 5% a year.</p><Link className="btn rounded-full! mt-6" to={`/turnaround?c=${c.id}`}>Use all 12 controls <Arrow /></Link></Slab>
}

const LOOKS: [string, Art][] = [['bg-sun text-onsun', 'range'], ['bg-rani text-white', 'dawn'], ['bg-night text-onnight', 'slabs']]
export function PhoneLanding() {
  const s = byId('swiggy') ?? startups[0], o = s && look(s)
  return <><Cover />
    <Story label="Where ₹100 goes" place="top" className="bg-[#ffb21f] text-[#170f3d]" cards={Array.from({ length: PEAK_STEPS + 1 }, (_, i) => <PeakCaption key={i} i={i - 1} />)} art={(t, W, H) => <PeakFrame p={along(PEAK_STOPS, t)} W={W} H={H - 64} />} /><p className="sr-only">{PEAK_STORY}</p>
    {BERG_OK && <><Story label="Why accounts matter" className="berg-story bg-[#ffb21f] text-[#170f3d]" card="rounded-[26px] p-5 bg-[#120a33] text-[#fff7e6]" cards={BERG_STOPS.map((_, i) => <BergCaption key={i} i={i} />)} art={(t, W, H) => <BergFrame p={along(BERG_STOPS, t)} W={W} H={H} />} /><p className="sr-only">{BERG_STORY}</p></>}
    <Part title={`${word(companies.length)} companies, scored on the same rules`} lead={`${FIGURES.toLocaleString('en-IN')} figures, each with its page number. ${ranked.length > shown.length ? 'Swipe through nine of them, from strongest to weakest.' : 'Swipe through them.'}`}><Cards label="Companies from strongest to weakest" wide={76}>{shown.map(({ c, h, v }) => <Link key={c.id} to={`/companies/${c.id}`} className={`press on-colour flex flex-col min-h-[25rem] rounded-[28px] overflow-hidden text-white ${c.kind === 'startup' ? 'bg-rani' : 'bg-neel'}`}><span className="p-5"><span className="flex items-start justify-between gap-3"><span className="poster text-[1.7rem]">{brief(c)}</span><span className="poster text-6xl leading-[.8] text-sun">{h.score}</span></span><span className="block mt-3 leading-snug">{v.split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.')}</span></span><span className="mt-auto block"><Peak s={h.score!} /></span></Link>)}</Cards></Part>
    <Rescue />
    {o && <Part title="Then look two years ahead" lead={<>A hundred possible futures for {brief(s)}. In {Math.round(o.covers * 100)} of them, its operations earn enough to pay its interest.</>}><Futures o={o} name={brief(s)} /><Link className="btn rounded-full! mt-6" to="/outlook">See every outlook <Arrow /></Link></Part>}
    <Slab colour="on-colour bg-night text-onnight"><h2 className="text-[2.3rem]">Every figure has a page number</h2><p className="mt-3">Tap one. It opens the company’s own report at the page we read.</p><ul className="mt-7">{proof.map((r) => <li key={r.what}><a href={r.href} target="_blank" rel="noreferrer" className="flex items-center gap-4 border-t-2 border-onnight/20 py-4"><span className="grow"><span className="poster text-[2rem] text-sun block">{r.v}</span><span className="block text-[.98rem] leading-snug mt-1">{r.what}</span></span><span className="text-sm font-semibold whitespace-nowrap">Page {r.page}</span><Chevron /></a></li>)}</ul></Slab>
    <Part title="Who it is for"><div className="grid gap-3">{WHO.map(([t, p, go, to], i) => <Seen key={t}><Link to={to} className={`press on-colour up relative overflow-hidden flex flex-col rounded-[28px] p-6 min-h-72 ${LOOKS[i][0]}`}><Poster kind={LOOKS[i][1]} className="absolute bottom-0 right-0 h-28 w-[60%]" /><h3 className="relative text-[2rem]">{t}</h3><span className="relative mt-3">{p}</span><span className="relative mt-auto pt-24 font-semibold inline-flex items-center gap-3">{go}<Arrow /></span></Link></Seen>)}</div></Part>
    {metas.length > 0 && <Part title="New to this? Start here"><ul>{['what-is-private-equity-in-india', 'how-to-read-an-annual-report-india', 'suzlon-turnaround-story'].flatMap((x) => metas.filter((m) => m.slug === x)).map((m) => <Read key={m.slug} a={m} />)}</ul><Link className="btn rounded-full! mt-6" to="/articles">All {metas.length} articles <Arrow /></Link></Part>}
    <Part title="Common questions">{ASK.map(([q, a]) => <Fold key={q} title={q}>{a}</Fold>)}</Part>
    <section className="on-colour relative overflow-hidden bg-[#ffb21f] text-[#170f3d] mt-16 -mb-24 px-5 pt-16 pb-44 text-center"><div className="absolute left-1/2 -translate-x-1/2 bottom-[-60vw] size-[130vw] rounded-full bg-[#ffe3a1]" aria-hidden="true" /><h2 className="relative text-[clamp(3rem,15vw,4.4rem)] leading-[.9]">Pick a company. Open it up.</h2><Link className="press relative inline-flex items-center gap-3 min-h-14 px-7 mt-8 rounded-full bg-[#170f3d] text-[#fff7e6] font-semibold" to="/overview">Open the app <Arrow /></Link></section></>
}
