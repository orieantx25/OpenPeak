import type { CSSProperties } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Range } from '../art.tsx'
import { Heat } from '../charts.tsx'
import { summary, Spark } from '../company-parts.tsx'
import { AskLink } from '../contact.tsx'
import { brief, companies, FIGURES, RBI, startups } from '../data.ts'
import { Asked, Industries, Pairs, Reads } from '../guide.tsx'
import { LabMark } from '../lab.tsx'
import { Ranking } from '../phone/crowd.tsx'
import { usePhone } from '../phone/use-phone.ts'
import type { Derived, N } from '../lib/finance.ts'
import { SITE } from '../site.ts'
import { biggest, industries, LAB_PRODUCTS, pairs, pairShort, type Pair } from '../topics.ts'
import { Arrow, Band, Chart, cr, fmt, PageHead, Section, tone, word } from '../ui.tsx'
import { NotFound } from './missing.tsx'

type Row = ReturnType<typeof summary>
const best = (rows: Row[], f: (r: Row) => N, low = false) => rows.filter((r) => f(r) !== null).sort((a, b) => (f(b)! - f(a)!) * (low ? -1 : 1))[0]

/* ---------- One industry ---------- */
export function IndustryPage() {
  const i = industries.find((x) => x.slug === useParams().id), phone = usePhone(); if (!i) return <NotFound />
  const list = biggest(i), rows = list.map(summary), ranked = [...rows].sort((a, b) => (b.h.score ?? -1) - (a.h.score ?? -1)), paid = rows.filter((r) => (r.d.netProfit ?? -1) > 0).length
  const facts = ([['Healthiest', best(rows, (r) => r.h.score), (r: Row) => `${r.h.score}`, 'out of 100', 'bg-neel text-white'], ['Growing fastest', best(rows, (r) => r.d.growth), (r: Row) => fmt(r.d.growth, '%', 0), 'more sales than a year ago', 'bg-rani text-white'], ['Keeps the most of each sale', best(rows, (r) => r.d.ebitdaMargin), (r: Row) => `₹${fmt(r.d.ebitdaMargin, '', 0)}`, 'of every ₹100, before depreciation', 'bg-night text-onnight'], ['Earns most on its capital', best(rows, (r) => r.d.roce), (r: Row) => fmt(r.d.roce, '%', 0), 'a year, before interest and tax', 'bg-sun text-onsun']] as const).filter((f) => f[1])
  const names = new Set(list.map((c) => c.id))
  return <><PageHead colour="sun" title={i.heading} small lead={`${word(list.length)} companies with ${cr(rows.reduce((t, r) => t + (r.d.revenue ?? 0), 0))} of yearly sales between them. ${paid === list.length ? 'All of them made' : paid ? `${word(paid)} of them made` : 'None of them made'} a net profit in the latest accounts.`}><p className="mt-6"><Link className="link" to="/companies">All companies</Link></p></PageHead>
    {!phone && <div className="on-colour bg-sun -mt-6" style={{ '--on-sky': 'var(--on-sun)' } as CSSProperties}><Range list={list} /></div>}
    <div className="wrap pb-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mt-10 sm:mt-14">{facts.map(([l, r, show, unit, k]) => <Link key={l} to={`/companies/${r.c.id}`} className={`press on-colour rounded-[22px] p-4 sm:p-6 min-h-52 sm:min-h-64 flex flex-col ${k}`}><span className="font-semibold leading-tight">{l}</span><span className="poster text-5xl sm:text-6xl mt-auto pt-6">{show(r)}</span><span className="text-sm mt-1 leading-snug">{unit}</span><span className="poster text-xl sm:text-2xl mt-4">{brief(r.c)}</span></Link>)}</div>
      <Section title="From healthiest to weakest" lead="The score adds up growth, profit, interest cover, debt and cash, on the same rules for everyone."><ol>{ranked.map(({ c, d, h, v }) => <li key={c.id} className="group relative border-t-2 border-line last:border-b-2 py-6 grid grid-cols-[4.5rem_1fr] lg:grid-cols-[6rem_1fr_auto_9rem_9rem] gap-x-5 lg:gap-x-8 gap-y-3 items-center"><p className="poster text-5xl sm:text-6xl" aria-label={`Health score ${h.score ?? 'not available'}`}>{h.score ?? '–'}</p>
        <div className="min-w-0"><h3 className="text-2xl sm:text-3xl"><Link to={`/companies/${c.id}`} className="after:absolute after:inset-0 group-hover:underline underline-offset-4">{c.short}</Link></h3><p className="mt-1.5 max-w-[52ch]"><span className={`font-semibold ${tone(h.band)}`}>{h.band}.</span> <span className="text-muted">{v}</span></p></div><span className="hidden lg:block"><Spark c={c} /></span>
        <div className="max-lg:col-start-2 flex flex-wrap gap-x-8 gap-y-2 lg:contents">{([[`Sales, ${d.fy}`, cr(d.revenue)], [(d.netProfit ?? 0) < 0 ? 'Net loss' : 'Net profit', cr(d.netProfit === null ? null : Math.abs(d.netProfit))]] as const).map(([l, x]) => <div key={l}><p className="text-sm text-muted">{l}</p><p className="poster text-2xl whitespace-nowrap">{x}</p></div>)}</div></li>)}</ol></Section>
      <Section title="Measure by measure" lead={phone ? undefined : 'Darker is better. Read across for one company, or down to see who leads.'}>{phone ? <Ranking list={list} /> : <Heat list={list} />}</Section>
    </div>
    <Pairs title="Side by side" list={pairs.filter((p) => names.has(p.a.id) || names.has(p.b.id))} />
    <Reads title="Learn to read these figures" slugs={['how-to-read-an-annual-report-india', 'ebitda-meaning-and-formula', 'roce-vs-roe']} />
    <Industries but={i.slug} title="Other industries" /><div className="pb-24" /></>
}

/* ---------- Two companies side by side ---------- */
const LINES: [label: string, get: (d: Derived) => N, show: (v: N) => string, low?: boolean][] = [
  ['Sales', (d) => d.revenue, (v) => cr(v)], ['Sales growth', (d) => d.growth, (v) => fmt(v, '%')], ['Net profit or loss', (d) => d.netProfit, (v) => cr(v)], ['Operating margin', (d) => d.ebitdaMargin, (v) => fmt(v, '%')], ['Debt and leases', (d) => d.debt, (v) => cr(v), true], ['Interest cover', (d) => d.interestCover, (v) => fmt(v, '×')], ['Return on capital', (d) => d.roce, (v) => fmt(v, '%')], ['Free cash flow', (d) => d.fcf, (v) => cr(v)], ['Days customers take to pay', (d) => d.receivableDays, (v) => fmt(v, '', 0), true],
]
/** Plain findings about the pair, each from two figures of the same year. */
export function findings(p: Pair): [string, string][] {
  const { a, b, da, db, fy } = p, A = brief(a), B = brief(b), out: [string, string][] = [], x = (v: number) => v.toLocaleString('en-IN', { maximumFractionDigits: 1 })
  if (da.revenue && db.revenue) { const [big, small, r] = da.revenue >= db.revenue ? [A, B, da.revenue / db.revenue] : [B, A, db.revenue / da.revenue]; out.push([`Which is bigger, ${A} or ${B}?`, r < 1.05 ? `They are about the same size: ${cr(da.revenue)} of sales for ${A} and ${cr(db.revenue)} for ${B} in ${fy}.` : `${big}. It sold ${r >= 1.95 ? `${x(r)} times as much as ${small}` : `${fmt((r - 1) * 100, '%', 0)} more than ${small}`} in ${fy}: ${cr(Math.max(da.revenue, db.revenue))} against ${cr(Math.min(da.revenue, db.revenue))}.`]) }
  if (da.netProfit !== null && db.netProfit !== null) { const say = (n: string, v: number) => `${n} made a net ${v >= 0 ? 'profit' : 'loss'} of ${cr(Math.abs(v))}`; out.push([`Which is more profitable?`, `${say(A, da.netProfit)} in ${fy}, and ${say(B, db.netProfit)}.${da.ebitdaMargin !== null && db.ebitdaMargin !== null ? ` From every ₹100 of sales, ${A} ${da.ebitdaMargin >= 0 ? 'kept' : 'lost'} ₹${fmt(Math.abs(da.ebitdaMargin))} and ${B} ${db.ebitdaMargin >= 0 ? 'kept' : 'lost'} ₹${fmt(Math.abs(db.ebitdaMargin))}, before depreciation and interest.` : ''}`]) }
  if (da.growth !== null && db.growth !== null) out.push(['Which is growing faster?', `${da.growth >= db.growth ? A : B}. ${A}’s sales ${da.growth >= 0 ? 'rose' : 'fell'} ${fmt(Math.abs(da.growth), '%')} in ${fy}, and ${B}’s ${db.growth >= 0 ? 'rose' : 'fell'} ${fmt(Math.abs(db.growth), '%')}.${p.note?.includes('like for like') ? ` ${p.note}` : ''}`])
  if (da.netDebt !== null && db.netDebt !== null) { const say = (n: string, v: number) => v <= 0 ? `${n} holds ${cr(-v)} more cash and short-term investments than it owes` : `${n} owes ${cr(v)} after counting its cash`; out.push(['Which owes more?', `${say(A, da.netDebt)}. ${say(B, db.netDebt)}. Both include leases, at the end of ${fy}.`]) }
  return out
}
export function ComparePage() {
  const p = pairs.find((x) => x.slug === useParams().id), phone = usePhone(); if (!p) return <NotFound />
  const A = brief(p.a), B = brief(p.b), sides = [[p.a, p.sa, 'bg-neel', A], [p.b, p.sb, 'bg-rani', B]] as const, two = (f: (d: Derived) => N) => [{ name: A, data: p.all[0].map(f) }, { name: B, data: p.all[1].map(f) }], lines = two((d) => d.ebitdaMargin).map((s) => ({ ...s, kind: 'line' as const }))
  const lead = p.sa === null || p.sb === null ? `${A} and ${B}, from their own accounts` : p.sa === p.sb ? `${A} and ${B} are equally healthy` : `${p.sa > p.sb ? A : B} is in better health`
  return <><h1 className="sr-only">{p.a.short} vs {p.b.short}: revenue, profit and debt compared</h1>
    <div className={`grid grid-cols-2 text-white ${phone ? 'rounded-b-[32px] overflow-hidden' : '-mt-20'}`}>{sides.map(([c, s, k], n) => <Link key={c.id} to={`/companies/${c.id}`} className={`on-colour group ${k} ${phone ? 'px-5 pt-[calc(92px+env(safe-area-inset-top))] pb-8' : `pt-40 pb-16 px-10 xl:px-16 ${n ? '' : 'text-right'}`} min-w-0`}><p className={`poster ${phone ? 'text-[clamp(1.5rem,7.5vw,2.2rem)]' : 'text-[clamp(2.4rem,5vw,4.6rem)]'} group-hover:underline underline-offset-8`}>{A === B ? c.short : brief(c)}</p><p className={`poster leading-[.8] text-sun ${phone ? 'text-[6.2rem] mt-6' : 'text-[clamp(9rem,19vw,17rem)] mt-10'}`}>{s ?? '–'}</p><p className="mt-5 leading-snug">Health out of 100, {p.fy}</p></Link>)}</div>
    <div className="wrap">
      <Section title={lead} lead={`Both are read in ${p.fy}, the latest year we hold for the two of them.${p.note ? ` ${p.note}` : ''}`}>
        <table className="w-full table-fixed"><thead><tr className="text-left"><th className="w-[36%] sm:w-[30%] pb-3"><span className="sr-only">Measure</span></th>{sides.map(([c, , , n]) => <th key={c.id} className="pb-3 pr-2 align-bottom poster text-xl sm:text-2xl">{n}</th>)}</tr></thead>
          <tbody>{LINES.map(([l, f, show, low]) => { const a = f(p.da), b = f(p.db), win = l === 'Sales' || a === null || b === null || a === b ? null : (a > b) !== !!low ? 0 : 1; return <tr key={l} className="border-t-2 border-line"><th scope="row" className="text-left font-semibold py-4 pr-3 align-middle leading-snug">{l}</th>{[a, b].map((v, n) => <td key={n} className="py-4 pr-2 num"><span className={win === n ? 'inline-block bg-sun text-onsun rounded-lg px-2 sm:px-3 py-1 -ml-2 sm:-ml-3 poster text-lg sm:text-3xl' : 'poster text-lg sm:text-3xl'}>{show(v)}</span></td>)}</tr> })}</tbody></table>
        <p className="text-sm text-muted mt-4">Marigold marks the better figure. Size is left unmarked, because bigger is not better by itself.</p></Section>
      <Section title="How they got here"><div className="grid lg:grid-cols-2 gap-5"><Chart title="Sales" note="₹ crore, from operations" labels={p.years} unit="cr" series={two((d) => d.revenue)} /><Chart title="Operating margin" note="Kept from each ₹100 of sales, before depreciation and interest" labels={p.years} unit="%" series={lines} /><Chart title="Net profit or loss" note="₹ crore" labels={p.years} unit="cr" series={two((d) => d.netProfit)} /><Chart title="Free cash flow" note="Cash from operations left after investment, ₹ crore" labels={p.years} unit="cr" series={two((d) => d.fcf)} /></div></Section>
    </div>
    <Asked title={`${pairShort(p)}, in short`} list={findings(p)} />
    <section className="wrap pt-14"><div className="flex flex-wrap gap-3">{sides.map(([c, , , n]) => <Link key={c.id} className="btn" to={`/companies/${c.id}`}>Everything on {n} <Arrow /></Link>)}</div><p className="text-sm text-muted mt-6 max-w-[70ch]">From each company’s own audited accounts. Every figure and its page is on the company’s page. This compares businesses, not shares, and is not investment advice.</p></section>
    <Pairs title="More comparisons" list={pairs.filter((x) => x !== p).sort((x, y) => +(y.a.industry === p.a.industry) - +(x.a.industry === p.a.industry)).slice(0, phone ? 4 : 6)} /><div className="pb-24" /></>
}

/* ---------- Who makes this ---------- */
export function AboutPage() {
  const phone = usePhone()
  return <><PageHead art="range" colour="sun" title={`Why ${SITE.name} exists`} lead="Every listed Indian company publishes its accounts. Few people can read them. We turn them into pictures and plain words, for free." />
    <div className="wrap">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mt-12">{([[companies.length, 'Indian companies', 'bg-neel text-white'], [startups.length, 'of them startups', 'bg-rani text-white'], [FIGURES.toLocaleString('en-IN'), 'figures, each with its page number', 'bg-night text-onnight'], [0, 'rupees to use it', 'bg-sun text-onsun']] as const).map(([n, l, k]) => <div key={l} className={`on-colour rounded-[22px] p-5 sm:p-7 min-h-44 sm:min-h-56 flex flex-col ${k}`}><p className="poster text-5xl sm:text-7xl">{n}</p><p className="mt-auto pt-5 font-semibold leading-snug">{l}</p></div>)}</div>
      <Section title="How we work"><div className="grid md:grid-cols-3 gap-x-10 gap-y-8">{([['We read the reports', 'Figures come from the annual report each company publishes on its own site. Each one was looked up again on its page, and three totals must match before a company goes live.'], ['The rules are open', 'Scores, warnings and forecasts come from fixed rules that anyone can check. We publish how the forecast did on past years, misses included.'], ['We take no side', `No buy or sell calls and no price targets. Averages come from the Reserve Bank of India’s figures for ${RBI.companies.toLocaleString('en-IN')} companies.`]] as const).map(([t, x]) => <div key={t} className="border-t-4 border-ink pt-5"><h3 className="text-3xl">{t}</h3><p className="mt-3 text-lg">{x}</p></div>)}</div><Link className="btn mt-9" to="/method">Method and sources <Arrow /></Link></Section>
    </div>
    <Band colour="night" className={phone ? 'mt-16 mx-3 rounded-[32px]' : 'mt-28'}><div className="grid lg:grid-cols-[1fr_1.5fr] gap-x-16 gap-y-10"><div><LabMark size={64} /><h2 className="h-sec mt-6">Made by {SITE.owner}</h2><p className="text-lg mt-5 max-w-[36ch]">A small research lab that builds focused tools. {SITE.name} is its tool for understanding Indian businesses.</p><a className="btn mt-8" href={SITE.ownerUrl} target="_blank" rel="noopener">Visit the lab <Arrow /></a></div>
      <div><h3 className="text-2xl mb-3">Its other tools</h3><ul>{LAB_PRODUCTS.map(([n, what, state, to]) => <li key={n} className="border-t-2 border-onnight/20"><a href={to} target="_blank" rel="noopener" className="group grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 py-4"><span className="poster text-2xl group-hover:underline underline-offset-4">{n}</span><span className="text-sm font-semibold self-center">{state}</span><span className="col-span-2 opacity-85 max-w-[52ch]">{what}</span></a></li>)}</ul></div></div></Band>
    <div className="wrap py-20 flex flex-wrap items-end justify-between gap-8"><h2 className="h-sec max-w-[16ch]">Want a company looked at closely?</h2><AskLink topic="deep" className="btn btn-main">Write to us <Arrow /></AskLink></div></>
}
