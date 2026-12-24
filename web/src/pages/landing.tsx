import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { metas } from 'virtual:articles'
import { Futures } from '../art.tsx'
import { brief, byId, companies, look, startups } from '../data.ts'
import { Iceberg } from '../iceberg.tsx'
import { deriveAll, get, health, verdict } from '../lib/finance.ts'
import { baseOf, defaults, simulate } from '../lib/simulate.ts'
import type { Metric } from '../lib/types.ts'
import { canMove } from '../motion.tsx'
import { Opening } from '../scene.tsx'
import { Arrow, Band, cr, word } from '../ui.tsx'
import { Tile } from './articles.tsx'

const FIGURES = companies.reduce((a, c) => a + c.years.reduce((b, y) => b + Object.values(y.values).filter((f) => f?.v !== null).length, 0), 0)

/* ---------- Companies pass sideways while the page scrolls down ---------- */
const ranked = companies.map((c) => { const ds = deriveAll(c); return { c, h: health(ds), v: verdict(ds) } }).filter((r) => r.h.score !== null).sort((a, b) => b.h.score! - a.h.score!)
const shown = ranked.length <= 9 ? ranked : Array.from({ length: 9 }, (_, i) => ranked[Math.round((i * (ranked.length - 1)) / 8)])
const Peak = ({ s }: { s: number }) => { const h = 40 + s * 2.1, y = 260 - h; return <svg viewBox="0 0 340 260" className="w-full block" aria-hidden="true"><polygon points={`0,260 58,${260 - h * 0.34} 104,${260 - h * 0.62} 170,${y} 226,${260 - h * 0.58} 284,${260 - h * 0.28} 340,260`} fill="#fff7e6" opacity=".92" /><polygon points={`170,${y} 226,${260 - h * 0.58} 284,${260 - h * 0.28} 340,260 190,260 158,${260 - h * 0.3} 186,${260 - h * 0.6}`} fill="#170f3d" opacity=".22" /></svg> }
function Parade() {
  const outer = useRef<HTMLDivElement>(null), track = useRef<HTMLUListElement>(null), [far, setFar] = useState(0)
  useEffect(() => {
    const o = outer.current, t = track.current; if (!o || !t || !canMove() || !matchMedia('(min-width:900px)').matches) return
    let frame = 0
    const size = () => setFar(Math.max(0, t.scrollWidth - document.documentElement.clientWidth)), move = () => { frame = 0; const d = t.scrollWidth - document.documentElement.clientWidth, r = o.getBoundingClientRect(), k = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))); t.style.transform = `translate3d(${(-k * d).toFixed(1)}px,0,0)` }
    const on = () => { frame ||= requestAnimationFrame(move) }; size(); on(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', size); addEventListener('resize', on)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', size); removeEventListener('resize', on); cancelAnimationFrame(frame); t.style.transform = '' }
  }, [])
  // Tabbing to a company off to the side scrolls the page to where it is in view.
  const focus = (i: number) => { const o = outer.current; if (far && o) { o.querySelector('.parade')!.scrollLeft = 0; window.scrollTo({ top: o.offsetTop + (i / (shown.length - 1)) * far, behavior: 'instant' }) } }
  return <div ref={outer} style={{ height: far ? `calc(100svh + ${far}px)` : undefined }}><div className={`parade ${far ? 'sticky top-0 h-[100svh] flex flex-col justify-center pt-20 overflow-hidden' : 'py-24 overflow-x-auto snap-x'}`}>
    <div className={`wrap w-full ${far ? '' : 'sticky left-0'}`}><h2 className="h-sec max-w-[18ch]">{word(companies.length)} companies, scored on the same rules</h2><p className="text-lg text-muted mt-4 max-w-[52ch]">Growth, profit, debt and cash become one health score out of 100. {ranked.length > shown.length ? 'Here are nine of them, from strongest to weakest.' : 'Here they are, from strongest to weakest.'}</p></div>
    <ul ref={track} className="flex gap-5 w-max mt-10 px-[max(20px,calc((100vw-1240px)/2+40px))]">{shown.map(({ c, h, v }, i) => <li key={c.id} className="snap-center"><Link to={`/companies/${c.id}`} onFocus={() => focus(i)} className={`on-colour group flex flex-col w-[min(78vw,340px)] h-[min(56svh,460px)] min-h-[380px] rounded-[26px] overflow-hidden ${c.kind === 'startup' ? 'bg-rani' : 'bg-neel'} text-white`}>
      <span className="p-6 pb-0"><span className="flex items-start justify-between gap-3"><span className="poster text-3xl">{brief(c)}</span><span className="poster text-6xl leading-[.8] text-sun">{h.score}</span></span><span className="block mt-3 text-[.98rem] leading-snug">{v.split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.')}</span></span>
      <span className="mt-auto block transition-transform duration-500 origin-bottom group-hover:scale-y-110"><Peak s={h.score!} /></span></Link></li>)}</ul></div></div>
}

/* ---------- A small working turnaround ---------- */
function Try() {
  const c = byId('vodafone-idea') ?? ranked.at(-1)!.c, b = baseOf(c), [price, setPrice] = useState(10), [swap, setSwap] = useState(20); if (!b) return null
  const ds = deriveAll(c), a = defaults(b, ds.at(-1)!.growth), idle = simulate(b, a), run = simulate(b, { ...a, price, newEquity: (b.debt * swap) / 100 }), end = run[4].netProfit, won = end > 0
  const all = [...idle, ...run].map((y) => y.netProfit), hi = Math.max(3000, ...all) * 1.15, lo = Math.min(...idle.map((y) => y.netProfit)) * 1.12, x = (i: number) => 20 + i * 118, y = (v: number) => 20 + ((hi - v) / (hi - lo)) * 300, line = (s: typeof run) => s.map((q, i) => `${i ? 'L' : 'M'}${x(i)} ${y(q.netProfit)}`).join('')
  const dial = (label: string, v: number, set: (n: number) => void, max: number, unit: string) => <label className="block"><span className="flex justify-between items-baseline gap-4 font-semibold"><span>{label}</span><span className="poster text-4xl num">{v}{unit}</span></span><input type="range" className="dial mt-2" min="0" max={max} value={v} onChange={(e) => set(+e.target.value)} /></label>
  return <Band colour="neel"><div className="grid lg:grid-cols-2 gap-x-16 gap-y-12 items-center"><div><h2 className="h-sec">Now try to rescue {brief(c)}</h2><p className="text-lg mt-5 max-w-[46ch]">It earns well from its network, but interest and wear eat all of it. Move the two controls.</p>
    <div className="grid gap-7 mt-9 max-w-md">{dial('Raise prices once by', price, setPrice, 40, '%')}{dial('Turn this much debt into shares', swap, setSwap, 80, '%')}</div><p className="text-sm mt-6 opacity-85 max-w-[52ch]">This is a simple model, not a forecast. It assumes customers stay after a price rise and costs grow 5% a year.</p></div>
    <div><p className="poster text-4xl sm:text-5xl" role="status">{won ? <>It works: <span className="text-sun">{cr(end).replace(' ', '\u00a0')}</span> of profit in year five.</> : <>Still losing <span className="text-sun">{cr(-end).replace(' ', '\u00a0')}</span> in year five.</>}</p>
      <svg viewBox="0 0 560 350" className="w-full mt-8 overflow-visible" role="img" aria-label={`Net profit by year. With your changes, year five is ${cr(end)}. With no change it is ${cr(idle[4].netProfit)}.`}>
        <rect x="0" y="0" width="540" height={y(0)} fill="#ffb21f" opacity={won ? 0.25 : 0.1} style={{ transition: 'opacity .3s' }} /><line x1="0" x2="540" y1={y(0)} y2={y(0)} stroke="#fff" strokeWidth="2" /><text x="8" y={y(0) - 9} fill="#fff" fontSize="14" fontWeight="600">Profit</text><text x="8" y={y(0) + 21} fill="#fff" fontSize="14" fontWeight="600">Loss</text>
        <path d={line(idle)} fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="3 8" strokeLinecap="round" opacity=".8" /><path d={line(run)} fill="none" stroke="#ffb21f" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
        {run.map((q, i) => <g key={i}><circle cx={x(i)} cy={y(q.netProfit)} r="8" fill="#ffb21f" /><text x={x(i)} y="345" textAnchor="middle" fill="#fff" fontSize="14">Year {i + 1}</text></g>)}</svg>
      <p className="text-sm mt-4 flex flex-wrap gap-x-6 gap-y-1"><span className="inline-flex items-center gap-2"><span className="w-6 h-1.5 rounded bg-sun" />Your plan</span><span className="inline-flex items-center gap-2"><span className="w-6 border-t-[3px] border-dotted" />No change: {cr(idle[4].netProfit)} in year five</span></p>
      <Link className="btn mt-8" to={`/turnaround?c=${c.id}`}>Use all 12 controls <Arrow /></Link></div></div></Band>
}

/* ---------- Proof ---------- */
const PROOF: [string, Metric, string][] = [['swiggy', 'revenue', 'Swiggy’s sales'], ['suzlon', 'netProfit', 'Suzlon’s net profit'], ['vodafone-idea', 'financeCosts', 'Vodafone Idea’s interest and finance costs'], ['v-mart', 'operatingCashFlow', 'V-Mart’s cash from operations']]
const proof = PROOF.flatMap(([id, m, what]) => { const c = byId(id), y = c?.years.at(-1), f = y?.values[m], s = c?.sources.find((q) => q.id === f?.src); return f && s && f.v !== null && f.page ? [{ what: `${what}, ${y!.fy}`, v: cr(get(y, m)), href: `${s.url}#page=${f.page}`, page: f.page }] : [] })

const WHO: [string, string, string, string][] = [['You want to work in finance', 'Learn to read a business from real Indian accounts, in short articles with live charts.', 'Start reading', '/articles'], ['You run a business', 'Choose your annual report PDF, or fill in one sheet, and get the same analysis. The file never leaves your browser.', 'Analyse your company', '/your-company'], ['You buy, lend or advise', 'Compare companies on the same rules, test a buyout price, or ask us for a written brief.', 'Open the buyout lab', '/buyout']]
const ASK: [string, ReactNode][] = [
  ['Is it free?', 'Yes. Every page and tool is free to use, and there is nothing to sign up for.'],
  ['Where do the figures come from?', <>From each company’s own audited accounts. Every figure links to its page in the report. <Link className="link" to="/method">See the method</Link></>],
  ['Does it tell me which shares to buy?', 'No. It explains how a business is doing. It gives no buy or sell calls and no price targets.'],
  ['Can I trust the two-year outlook?', <>Treat it as a guide. We test it against past years and show where it missed. <Link className="link" to="/outlook">See the test results</Link></>],
  ['What happens to a file I upload?', 'It is read inside your browser and is not sent to us or anyone else.'],
  ['Why only listed startups?', 'Most private startups do not publish free accounts. We cover the ones that listed and now have to.'],
]
export function Landing() {
  const s = byId('swiggy') ?? startups[0], o = s && look(s)
  return <>
    <Opening facts={`${word(companies.length)} companies. ${FIGURES.toLocaleString('en-IN')} figures, each with its page number. Free to use.`} />
    <Iceberg />
    <Parade />
    <Try />
    {o && <section className="wrap py-24 sm:py-32 grid lg:grid-cols-[1fr_1.25fr] gap-x-16 gap-y-12 items-center *:min-w-0"><div><h2 className="h-sec">Then look two years ahead</h2><p className="text-lg mt-5 max-w-[44ch] text-muted">Here are a hundred possible futures for {brief(s)}, built from surprises that really happened to Indian startups. In {Math.round(o.covers * 100)} of 100, its operations earn enough to pay its interest.</p><Link className="btn mt-8" to="/outlook">See every outlook <Arrow /></Link></div><Futures o={o} name={brief(s)} /></section>}
    <Band colour="night"><h2 className="h-sec max-w-[16ch]">Every figure has a page number</h2><p className="text-lg mt-5 max-w-[48ch]">Choose one of these. It opens the company’s own report at the page we read.</p>
      <ul className="mt-12">{proof.map((r) => <li key={r.what} className="border-t-2 border-onnight/20 last:border-b-2"><a href={r.href} target="_blank" rel="noreferrer" className="proof group grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] gap-x-10 gap-y-1 items-baseline py-6"><span className="poster text-5xl sm:text-7xl text-sun">{r.v}</span><span className="text-xl">{r.what}</span><span className="font-semibold inline-flex items-center gap-3">PDF page {r.page}<span className="transition-transform group-hover:translate-x-2"><Arrow /></span></span></a></li>)}</ul></Band>
    <section className="wrap py-24 sm:py-32"><h2 className="h-sec">Who it is for</h2><ul className="mt-10">{WHO.map(([t, p, go, to]) => <li key={t}><Link to={to} className="who group grid lg:grid-cols-[1.1fr_1fr_12rem] gap-x-12 gap-y-3 items-center py-9 border-t-2 border-line"><h3 className="text-4xl sm:text-6xl max-w-[13ch]">{t}</h3><span className="text-lg max-w-[44ch]">{p}</span><span className="font-semibold inline-flex items-center gap-3 lg:justify-self-end">{go}<Arrow /></span></Link></li>)}</ul></section>
    {metas.length > 0 && <Band colour="tint"><div className="flex flex-wrap items-end justify-between gap-6 mb-10"><h2 className="h-sec">New to this? Start here</h2><Link className="btn" to="/articles">All {metas.length} articles <Arrow /></Link></div><div className="grid md:grid-cols-3 gap-5">{['what-is-private-equity-in-india', 'how-to-read-an-annual-report-india', 'suzlon-turnaround-story'].flatMap((x) => metas.filter((m) => m.slug === x)).map((m) => <Tile key={m.slug} a={m} />)}</div></Band>}
    <section className="wrap py-24 sm:py-32 grid lg:grid-cols-[1fr_1.6fr] gap-x-16 gap-y-10"><h2 className="h-sec">Common questions</h2><div>{ASK.map(([q, a]) => <details key={q} className="ask border-t-2 border-line last:border-b-2"><summary className="poster text-2xl sm:text-3xl py-6 flex justify-between gap-6 items-center">{q}<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" className="shrink-0"><path d="M11 2v18M2 11h18" stroke="currentColor" strokeWidth="3" /></svg></summary><p className="text-lg pb-7 max-w-[58ch]">{a}</p></details>)}</div></section>
    <section className="on-colour relative overflow-hidden bg-[#ffb21f] text-[#170f3d]"><div className="closing absolute left-[11vw] bottom-[-34vw] size-[78vw] rounded-full bg-[#ffe3a1]" aria-hidden="true" /><div className="wrap relative py-32 sm:py-48 text-center"><h2 className="text-[clamp(3.2rem,10vw,9.5rem)] leading-[.9]">Pick a company. Open it up.</h2><div className="flex flex-wrap justify-center gap-3 mt-10"><Link className="btn bg-[#170f3d]! text-[#fff7e6] border-[#170f3d]!" to="/overview">Open the app <Arrow /></Link></div></div></section>
  </>
}
