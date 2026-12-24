import { FitDetail, fitTitle } from '../fit-view.tsx'
import { fit } from '../lib/fit.ts'
import { INDUSTRIES, inIndustry, LARGEST, Options, useGroup, useMore } from '../groups.tsx'
import { FieldView, RaceView } from '../views.tsx'
import { metas } from 'virtual:articles'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CoinStory, Coins, Fan, Futures, Key, Poster, Range, Ridge, States, Strip, type Art } from '../art.tsx'
import { Climb, Heat, Mix, Panel, Recipe, Towers, Walk } from '../charts.tsx'
import { AskLink } from '../contact.tsx'
import { brief, byId, companies, deals, look, RBI, STARTUP_INDIA, startups } from '../data.ts'
import { cashWalk, changeWalk, profitWalk, returns, scores } from '../lib/analysis.ts'
import { checks, deriveAll, diagnose, get, health, RULES, verdict } from '../lib/finance.ts'
import { room } from '../lib/outlook.ts'
import { cashStory, coverStory, daysStory, debtStory, hundred, marginStory, salesStory } from '../lib/story.ts'
import type { Company, Metric } from '../lib/types.ts'
import { ROWS } from '../lib/upload.ts'
import { Count, Seen } from '../motion.tsx'
import { Arrow, Band, Chart, cr, fmt, PageHead, Section, Stat, tone, useStored, word } from '../ui.tsx'
import { Tile } from './articles.tsx'
import { NotFound } from './missing.tsx'

const summary = (c: Company) => { const ds = deriveAll(c); return { c, ds, d: ds.at(-1)!, h: health(ds), v: verdict(ds) } }
const list = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`

/** The first few names, and how many more there are. */
const named = (xs: string[]) => xs.length <= 5 ? list(xs) : `${xs.slice(0, 4).join(', ')} and ${xs.length - 4} more`

/** Findings for the front page, worked out from the accounts so they stay true after a sync. */
function takeaways() {
  const all = companies.map(summary), cannot = all.filter((x) => { const r = room(x.c); return r && r.kind !== 'room' })
  const climb = all.map((x) => ({ x, r: (x.d.revenue ?? 0) / (x.ds[0].revenue || Infinity) })).sort((a, b) => b.r - a.r)[0]
  const owed = all.map((x) => ({ x, i: hundred(x.c.years.at(-1)!)?.parts[4] ?? 0 })).sort((a, b) => b.i - a.i)[0]
  return [
    { n: `₹${owed.i}`, t: `of every ₹100 ${brief(owed.x.c)} earns from customers goes on interest.`, id: owed.x.c.id },
    { n: `${climb.r.toFixed(1)}×`, t: `is how much ${brief(climb.x.c)}’s sales have multiplied since ${climb.x.ds[0].fy}, the steepest climb here.`, id: climb.x.c.id },
    { n: `${Math.round((cannot.length / all.length) * 100)}%`, t: `of these ${all.length} companies do not earn enough from operations to pay their interest: ${named(cannot.sort((a, b) => (b.d.revenue ?? 0) - (a.d.revenue ?? 0)).map((x) => brief(x.c)))}.`, id: null },
  ]
}

/** A few well-known names from both ends, one tap away. */
const QUICK = [0, 7, 1, 8, 2, 9].flatMap((i) => LARGEST[i] ?? [])

export function Home() {
  const [pick, setPick] = useState('swiggy'), g = useGroup(), c = byId(pick) ?? companies[0], growth = Math.round((STARTUP_INDIA.recognised / STARTUP_INDIA.before - 1) * 100)
  const field = companies.map(summary), winners = field.filter((x) => (x.d.growth ?? -1) > RBI.salesGrowth.all && (x.d.ebitdaMargin ?? -1) > 0).length
  return <>
    <div className="on-colour relative overflow-hidden -mt-20 pt-20" style={{ background: 'var(--sky)', color: 'var(--on-sky)' }}>
      <div className="sunset absolute inset-0" aria-hidden="true"><div className="sunrise absolute rounded-full size-[56vw] md:size-[38vw] max-w-[600px] max-h-[600px] right-[-14vw] top-[6%] md:right-[7vw] md:top-[7%]" style={{ background: 'var(--disc)' }} /></div>
      <div className="wrap relative z-10 pt-8 sm:pt-10 pointer-events-none"><h1 className="hero-text text-[clamp(3rem,5.7vw,5.6rem)] max-w-[17.5ch] leading-[.95]">See which Indian businesses stand tall, and what would lift the rest.</h1>
        <p className="text-lg sm:text-xl mt-6 max-w-[40ch]">{word(companies.length)} companies, {word(startups.length).toLowerCase()} of them startups, read from their own audited accounts.</p>
        <div className="flex flex-wrap gap-3 mt-7 pointer-events-auto"><Link className="btn bg-night text-onnight border-night! hover:bg-neel!" to="/companies">Explore the companies <Arrow /></Link><Link className="btn" to="/your-company">Analyse your own</Link></div></div>
      <div className="relative mt-10 md:-mt-6 lg:-mt-16 xl:-mt-28"><Range key={g.on} list={g.list} /></div>
    </div>
    <Band colour="night"><div className="-mt-10 sm:-mt-16 mb-8">{g.chips}</div><p className="flex flex-wrap gap-x-6 gap-y-2 mb-14 text-sm"><span>Taller is healthier. Wider has more sales. Snow marks a strong score.</span><Key colour="var(--hill)">Established company</Key><Key colour="var(--rani)">Startup</Key><Link className="link" to="/method">How the score works</Link></p>
      <h2 className="sr-only">What the accounts say</h2>
      <ul>{takeaways().map((t) => <li key={t.n} className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-end gap-x-10 gap-y-3 py-8 first:pt-0 border-b-2 border-onnight/20 last:border-0 last:pb-0"><p className="poster text-[clamp(5rem,13vw,11.5rem)] leading-[.8] text-sun"><Count text={t.n} /></p><p className="text-2xl sm:text-3xl leading-snug">{t.t} {t.id && <Link className="link text-lg whitespace-nowrap" to={`/companies/${t.id}`}>See why</Link>}</p></li>)}</ul></Band>
    <div className="wrap"><Section title="Follow ₹100 from the customer’s pocket" lead="Each coin is one rupee of sales. Pick a company, then scroll to spend its coins.">
      <div className="flex flex-wrap items-center gap-2"><label className="flex items-center gap-3 mr-2"><span className="font-semibold">Company</span><select className="field" value={c.id} onChange={(e) => setPick(e.target.value)}><Options /></select></label>{QUICK.map((x) => <button key={x.id} className={`pick ${x.id === c.id ? 'bg-ink text-paper border-ink!' : ''}`} aria-pressed={x.id === c.id} onClick={() => setPick(x.id)}>{brief(x)}</button>)}</div>
      <CoinStory key={c.id} c={c} name={brief(c)} /></Section>
      <Section title="Everyone starts at ₹100. See who pulls away." lead="Sales since FY23, with the first year set to ₹100."><RaceView /></Section>
      <Section title={`${word(winners)} of ${word(field.length).toLowerCase()} are growing faster than average and making an operating profit`} lead="The marigold corner is where a buyer wants a company to be."><FieldView /></Section></div>
    <Band colour="tint" className="mt-24 sm:mt-32"><div className="grid lg:grid-cols-[1fr_1.15fr] gap-12 items-center"><div><h2 className="h-sec">India recognised {STARTUP_INDIA.recognised.toLocaleString('en-IN')} startups in {STARTUP_INDIA.year}, {growth}% more than the year before</h2><p className="text-lg mt-5 max-w-[46ch]">{(STARTUP_INDIA.states as [string, number][])[0][0]} leads, but five states and territories have passed 19,000 each.</p><Link className="btn mt-7" to="/startups">Go to startups <Arrow /></Link></div><States /></div></Band>
    <div className="stack">{([['/turnaround', 'Can it be fixed?', 'Move prices, costs and debt, and watch five years change.', 'bg-neel text-white', 'valley'], ['/buyout', 'Would a buyout pay?', 'Set the price, the loan and the sale. See the return.', 'bg-sun text-onsun', 'slabs'], ['/outlook', 'What happens next?', 'Two-year outlooks built from real Indian ups and downs.', 'bg-rani text-white', 'paths']] as [string, string, string, string, Art][]).map(([to, t, p, k, art]) =>
      <Link key={to} to={to} className={`on-colour group stack-card relative overflow-hidden ${k}`}><Poster kind={art} /><span className="wrap w-full relative py-16 flex flex-col min-h-[24rem] lg:min-h-[34rem]"><h2 className="text-6xl sm:text-8xl max-w-[8ch]">{t}</h2><span className="text-xl mt-6 max-w-[30ch]">{p}</span><span className="mt-auto pt-10 transition-transform group-hover:translate-x-3"><svg width="72" height="44" viewBox="0 0 54 34" aria-hidden="true"><path d="M0 17h49M34 2l16 15-16 15" fill="none" stroke="currentColor" strokeWidth="5" /></svg></span></span></Link>)}</div>
    {metas.length > 0 && <Band colour="tint"><div className="flex flex-wrap items-end justify-between gap-6 mb-10"><h2 className="h-sec">Learn to read a business</h2><Link className="btn" to="/articles">All articles <Arrow /></Link></div><div className="grid md:grid-cols-3 gap-5">{metas.filter((m, i) => metas.findIndex((x) => x.topic === m.topic) === i).slice(0, 3).map((m) => <Tile key={m.slug} a={m} />)}</div></Band>}
  </>
}

const Spark = ({ c }: { c: Company }) => { const v = c.years.map((y) => get(y, 'revenue') ?? 0), m = Math.max(...v); return <svg width="92" height="46" viewBox="0 0 92 46" aria-hidden="true">{v.map((q, i) => <rect key={i} x={i * 24} y={46 - (q / m) * 44} width="20" height={(q / m) * 44} rx="3" fill={i === v.length - 1 ? (c.kind === 'startup' ? 'var(--s3)' : 'var(--s1)') : 'var(--line)'} />)}</svg> }
export function Companies() {
  const [q, setQ] = useState(''), [trade, setTrade] = useState(''), [sort, setSort] = useState('health'), [kind, setKind] = useState('all'), [watch, setWatch] = useStored<string[]>('watchlist', []), [only, setOnly] = useState(false)
  const rows = useMemo(() => companies.map(summary), [])
  const found = rows.filter(({ c }) => `${c.name} ${c.short} ${c.ticker} ${c.sector} ${c.industry}`.toLowerCase().includes(q.trim().toLowerCase()) && (!only || watch.includes(c.id)) && (kind === 'all' || (kind === 'startup') === (c.kind === 'startup')) && (!trade || c.industry === trade))
    .sort((a, b) => sort === 'name' ? a.c.short.localeCompare(b.c.short) : sort === 'revenue' ? (b.d.revenue ?? 0) - (a.d.revenue ?? 0) : sort === 'growth' ? (b.d.growth ?? -999) - (a.d.growth ?? -999) : (b.h.score ?? -1) - (a.h.score ?? -1))
  const { shown, more } = useMore(found, 20), grid = useMore(found.map((x) => x.c), 20)
  return <><PageHead art="range" title="Companies" lead={`${word(companies.length)} Indian businesses. Every figure was read from the company’s own report and checked against its page.`}>
    <div className="flex flex-wrap gap-2 mt-8" role="group" aria-label="Kind of company">{[['all', 'All'], ['startup', 'Startups'], ['old', 'Established']].map(([k, l]) => <button key={k} className={`pick ${kind === k ? 'bg-night text-onnight border-night!' : ''}`} aria-pressed={kind === k} onClick={() => setKind(k)}>{l}</button>)}</div></PageHead>
    <div className="wrap pt-8 pb-24"><div className="flex flex-wrap gap-3 items-center"><label className="grow max-w-md"><span className="sr-only">Search</span><input className="field w-full" type="search" placeholder="Name, ticker or industry" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <label className="flex items-center gap-2">Industry <select className="field min-w-0 max-w-[15rem]" value={trade} onChange={(e) => setTrade(e.target.value)}><option value="">All</option>{INDUSTRIES.map((x) => <option key={x}>{x}</option>)}</select></label>
      <label className="flex items-center gap-2">Sort by <select className="field" value={sort} onChange={(e) => setSort(e.target.value)}><option value="health">Strongest first</option><option value="revenue">Largest sales</option><option value="growth">Fastest growth</option><option value="name">Name</option></select></label>
      <label className="flex items-center gap-2 min-h-11"><input type="checkbox" className="size-5" checked={only} onChange={(e) => setOnly(e.target.checked)} />Watchlist only</label></div>
    <p className="mt-6 text-muted" role="status">{found.length === companies.length ? `${found.length} companies` : `${found.length} of ${companies.length} companies`}</p>
    <ul className="mt-2">{shown.map(({ c, d, h, v }) => <li key={c.id} className="group relative border-b-2 border-line py-7 grid gap-x-8 gap-y-4 grid-cols-[auto_1fr_auto] lg:grid-cols-[auto_1fr_auto_auto] items-center">
      <p className="poster text-6xl sm:text-8xl w-[1.7em]" aria-label={`Health score ${h.score ?? 'not available'}`}>{h.score ?? '–'}</p>
      <div className="min-w-0"><h2 className="text-3xl sm:text-4xl"><Link to={`/companies/${c.id}`} className="after:absolute after:inset-0 group-hover:underline decoration-[3px] underline-offset-4">{c.short}</Link></h2><p className="mt-1"><span className={`font-semibold ${tone(h.band)}`}>{h.band}</span> · {c.sector}{c.kind === 'startup' ? ' · Startup' : ''}</p><p className="mt-2 max-w-[56ch] text-muted hidden sm:block">{v}</p></div>
      <button className="relative z-10 min-h-11 min-w-11 text-2xl lg:order-last" aria-pressed={watch.includes(c.id)} aria-label={`${watch.includes(c.id) ? 'Remove' : 'Add'} ${c.short} ${watch.includes(c.id) ? 'from' : 'to'} watchlist`} onClick={() => setWatch(watch.includes(c.id) ? watch.filter((x) => x !== c.id) : [...watch, c.id])}>{watch.includes(c.id) ? '★' : '☆'}</button>
      <div className="col-span-3 sm:col-start-2 sm:col-span-2 lg:col-auto flex flex-wrap items-end gap-x-8 gap-y-3"><Spark c={c} />{[[`Sales, ${d.fy}`, cr(d.revenue)], ['Growth', fmt(d.growth, '%')], ['Operating margin', fmt(d.ebitdaMargin, '%')]].map(([l, x]) => <div key={l} className="lg:w-28"><p className="text-sm text-muted whitespace-nowrap">{l}</p><p className="poster text-2xl whitespace-nowrap">{x}</p></div>)}</div></li>)}</ul>{more}
    {!found.length && <p className="card p-6 mt-3">{only && !watch.length ? 'Your watchlist is empty. Select the star beside a company to add it.' : 'No company matches. Try a shorter name, or analyse your own file.'}</p>}
    {found.length > 1 && <Section title="Every company, every measure" lead="Read across for one company, or down to see who leads. It follows the filters above."><Seen><Heat list={grid.shown} /></Seen>{grid.more}</Section>}</div></>
}

export function CompanyPage() { const c = byId(useParams().id); return c ? <Profile c={c} key={c.id} /> : <NotFound /> }

/** Names the cost that moved most between the first and last year. */
function mixTitle(c: Company) {
  const h = c.years.map(hundred), a = h[0], b = h.at(-1); if (!a || !b) return 'Where each year’s ₹100 went'
  const names = ['goods and materials', 'people', 'other running costs', 'wear of equipment', 'interest'], m = b.parts.map((x, i) => ({ i, by: x - a.parts[i] })).sort((p, q) => Math.abs(q.by) - Math.abs(p.by))[0]
  return Math.abs(m.by) < 2 ? 'The mix of costs has barely changed' : `Spending on ${names[m.i]} went from ₹${a.parts[m.i]} to ₹${b.parts[m.i]} of every ₹100`
}
const cashTitle = (cash: number, profit: number) => profit < 0 && cash < 0 ? `It used ${cash >= profit ? 'less' : 'more'} cash than the operating loss suggests` : `${cash >= profit ? 'More' : 'Less'} cash came in than operating profit suggests`
const climbTitle = (s: { fy: string; score: number | null }[]) => { const v = s.filter((x) => x.score !== null), a = v[0]?.score ?? 0, b = v.at(-1)?.score ?? 0; return b > a + 2 ? `Health climbed from ${a} to ${b}` : b < a - 2 ? `Health slipped from ${a} to ${b}` : `Health has held near ${b}` }
/** A menu that stays in view and marks the part being read. */
function Contents({ items }: { items: [string, string][] }) {
  const [on, set] = useState('')
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) set(e.target.id); else if ((document.getElementById(items[0][0])?.getBoundingClientRect().top ?? 0) > innerHeight * 0.4) set('') }), { rootMargin: '-20% 0px -70% 0px' })
    items.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el) }); return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the parts of a page do not change while it is open
  }, [])
  return <div className="sticky top-20 z-30 px-3 mt-4 no-print pointer-events-none"><nav aria-label="On this page" className="toc mx-auto w-fit max-w-full flex gap-1 overflow-x-auto rounded-full p-1.5 pointer-events-auto">{items.map(([id, l]) => <a key={id} href={`#${id}`} aria-current={on === id ? 'true' : undefined} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView() }} className={`whitespace-nowrap min-h-10 px-4 flex items-center rounded-full font-semibold text-[.95rem] transition-colors ${on === id ? 'bg-sun text-onsun' : 'text-muted hover:text-ink'}`}>{l}</a>)}</nav></div>
}
export function Profile({ c }: { c: Company }) {
  const { ds, d, h, v } = summary(c), found = diagnose(ds), labels = ds.map((x) => x.fy), mine = c.id === 'yours', cd = deals.filter((x) => x.companyId === c.id), bad = checks(c).filter((x) => x.ok === false), q = mine ? '' : `?c=${c.id}`
  const ft = fit(ds), o = look(c), r = room(c), hd = hundred(c.years.at(-1)!), inFive = o ? Math.round(o.covers * 100) : null
  const last = c.years.at(-1)!, pw = profitWalk(last), cw = changeWalk(c.years.at(-2), last), kw = cashWalk(d, last), re = returns(c, ds).at(-1), sc = scores(ds)
  const same = useMemo(() => [...companies.filter((x) => x.id !== c.id), c].map((x) => ({ c: x, d: deriveAll(x).find((y) => y.fy === RBI.period), y: x.years.find((y) => y.fy === RBI.period) })), [c]), mineThen = same.find((x) => x.c.id === c.id)?.d
  const de = (y: Company['years'][number] | undefined) => { const e = y ? get(y, 'equity') : null, a = y ? get(y, 'borrowingsLong') : null, b = y ? get(y, 'borrowingsShort') : null; return e === null || e <= 0 || a === null || b === null ? null : ((a + b) / e) * 100 }
  return <>
    <div className={`on-colour ${c.kind === 'startup' ? 'bg-rani' : 'bg-neel'} text-white overflow-hidden ${mine ? '' : '-mt-20 pt-20'}`}><div className="wrap pt-10 sm:pt-14">
      {!mine && <Link to="/companies" className="link">All companies</Link>}
      <div className="grid lg:grid-cols-[1fr_auto] gap-x-12 gap-y-8 mt-4 items-start"><div><h1 className="h-page">{c.short}</h1><p className="mt-3 text-lg">{[c.sector, c.hq, c.kind === 'startup' ? 'Startup' : ''].filter(Boolean).join(' · ')}</p><p className="text-2xl sm:text-3xl leading-snug mt-7 max-w-[32ch] font-medium">{v}</p>
        <div className="flex flex-wrap gap-3 mt-8 no-print"><Link className="btn bg-white text-[#170f3d] border-white! hover:bg-sun!" to={`/turnaround${q}`}>Test a turnaround <Arrow /></Link><Link className="btn" to={`/buyout${q}`}>Test a buyout</Link></div></div>
        <div className="lg:text-right lg:max-w-80"><p className="poster text-[clamp(7rem,17vw,14rem)] leading-[.76] text-sun">{h.score ?? '–'}</p><p className="text-xl font-semibold mt-5">{h.band === 'Not enough data' ? h.band : `${h.band} health, out of 100`}</p>{h.cap && <p className="mt-2 text-sm">{h.cap}</p>}</div></div></div>
      <div className="mt-6"><Ridge c={c} /></div></div>
    <Contents items={[['money', '₹100'], ['signs', 'Warning signs'], ['detail', 'Detailed analysis'], ...(mineThen ? [['peers', 'Against others'] as [string, string]] : []), ...(o && r ? [['next', 'Outlook'] as [string, string]] : []), ['fit', 'Buyout fit'], ['history', 'History'], ['proof', 'Proof']]} />
    <div className="wrap pb-24">
    {bad.length > 0 && <p role="alert" className="card border-l-4 border-bad p-4 mt-8"><strong>{bad.length} total{bad.length > 1 ? 's do' : ' does'} not add up:</strong> {bad.map((b) => `${b.name} (${b.fy}, out by ${cr(b.gap, 1)})`).join('; ')}. Check these figures before using the results.</p>}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8 mt-12"><Stat label={`Sales, ${d.fy}`} value={cr(d.revenue)} hint={d.growth === null ? undefined : `${d.growth >= 0 ? 'Up' : 'Down'} ${fmt(Math.abs(d.growth), '%')} on the year`} /><Stat label="Net profit" value={cr(d.netProfit)} hint={d.oneOff !== 0 ? `${cr(d.underlying)} before tax and one-off items` : undefined} /><Stat label={d.netDebt !== null && d.netDebt < 0 ? 'Net cash' : 'Net debt'} value={cr(d.netDebt === null ? null : Math.abs(d.netDebt))} hint="Debt and leases, less cash" />
      {d.runway !== null && d.ebitda !== null && d.ebitda < 0 ? <Stat label="Cash lasts about" value={`${Math.round(d.runway)} months`} hint="At this year’s pace, before longer deposits" /> : <Stat label="Operating margin" value={fmt(d.ebitdaMargin, '%')} hint="Before depreciation and interest" />}</div>
    <details className="mt-10"><summary className="min-h-11 flex items-center font-semibold"><span className="link">How the health score adds up</span></summary><ul className="mt-4 grid md:grid-cols-5 gap-6">{h.pillars.map((p) => <li key={p.key}><p className="poster text-3xl">{p.points === null ? '–' : p.points}<span className="text-base text-muted"> / 20</span></p><span className="block h-2.5 rounded-full bg-line overflow-hidden my-2"><span className="block h-full rounded-full" style={{ width: `${(p.points ?? 0) * 5}%`, background: 'var(--s1)' }} /></span><p className="font-semibold">{p.label}</p><p className="text-sm text-muted">{p.value === null ? 'Not found' : `${fmt(p.value)} ${p.unit}`}. {p.why}. No points at {p.low}, full points at {p.high}.</p></li>)}</ul></details>

    {hd && <Section id="money" title={hd.kept >= 0 ? `It keeps ₹${hd.kept} of every ₹100 customers pay` : `It spends ₹${hd.total} for every ₹100 customers pay`} lead={`Each coin is one rupee of ${d.fy} sales, before other income, one-off items and tax.`}><Coins c={c} /></Section>}

    <Section id="signs" title={found.length ? `${word(found.length)} warning sign${found.length > 1 ? 's' : ''} in the accounts` : 'No warning signs in the accounts'} lead={found.length ? 'Found by fixed rules, worst first.' : undefined}>
      {found.length ? <ol>{found.map((f, i) => <li key={f.id} className="border-t-2 border-line py-6 grid md:grid-cols-[4.5rem_1fr_1fr] gap-x-6 gap-y-2"><p className="poster text-5xl text-muted" aria-hidden="true">{i + 1}</p><div><h3 className="text-2xl sm:text-3xl max-w-[20ch]">{f.title}</h3><p className={`font-semibold mt-1 ${f.severity === 3 ? 'text-bad' : f.severity === 2 ? 'text-warn' : 'text-muted'}`}>{f.severity === 3 ? 'Serious' : f.severity === 2 ? 'Watch' : 'Minor'}</p></div><div><p className="text-lg">{f.evidence}</p><p className="mt-1 text-muted">{f.meaning}</p><p className="mt-2 text-sm"><strong>Ask management for:</strong> {f.ask.toLowerCase()}.</p></div></li>)}</ol>
        : <p className="text-lg max-w-[60ch]">None of the {RULES} warning rules was triggered in {d.fy}. That does not rule out problems the accounts do not show.</p>}</Section>

    <Section id="detail" title="Detailed analysis" lead={`Where the profit, the cash and the return come from. Money is in ₹ crore.`}><div className="grid lg:grid-cols-2 gap-5">
      {pw && <Panel title={`From ₹${fmt(d.revenue, '', 0)} crore of sales to a net ${(d.netProfit ?? 0) < 0 ? 'loss' : 'profit'} of ₹${fmt(Math.abs(d.netProfit ?? 0), '', 0)} crore`} note={`Each row in ${d.fy} starts where the last one ended.`}><Walk steps={pw} /></Panel>}
      {cw && <Panel title={cw.at(-1)!.to >= cw[0].to ? `Operating profit improved by ₹${fmt(cw.at(-1)!.to - cw[0].to, '', 0)} crore` : `Operating profit fell by ₹${fmt(cw[0].to - cw.at(-1)!.to, '', 0)} crore`} note={`What pushed it up or down between ${ds.at(-2)!.fy} and ${d.fy}.`}><Walk steps={cw} /></Panel>}
      <Panel wide title={mixTitle(c)} note="How each year’s ₹100 of sales was spent."><Mix c={c} /></Panel>
      {kw && <Panel title={cashTitle(d.ocf ?? 0, d.ebitda ?? 0)} note="From operating profit to the cash left after investment."><Walk steps={kw} /></Panel>}
      <Panel title={(d.equity ?? 0) < 0 ? 'It owes more than it owns' : `Owners’ money pays for ${fmt(((d.equity ?? 0) / (get(c.years.at(-1)!, 'totalAssets') || 1)) * 100, '%', 0)} of what it owns`} note={`Balance sheet at the end of ${d.fy}, ₹ crore.`}><Towers c={c} /></Panel>
      <Panel wide title={re?.roe == null ? 'Return on owners’ money cannot be measured' : `Owners’ money ${re.roe >= 0 ? 'earned' : 'lost'} ${fmt(Math.abs(re.roe), '%')} in ${d.fy}`} note={re?.roe == null ? 'Owners’ money has run out, so only the first two parts can be shown.' : 'Three things multiply together to make that return.'}><Recipe c={c} ds={ds} /></Panel>
      {sc.length > 1 && <Panel wide title={climbTitle(sc)} note="The same rules, using only what was known at the end of each year."><Climb ds={ds} /></Panel>}
      {!mine && c.industry && <Panel title={`${brief(c)} beside its neighbours`} note={`Companies here in ${c.industry[0].toLowerCase()}${c.industry.slice(1)}, latest year for each. ${brief(c)} is underlined.`} wide><div className="min-w-0"><Heat list={inIndustry(c.industry)} mine={c.id} /></div></Panel>}
    </div></Section>

    {mineThen && <Section id="peers" title={`Against ${RBI.companies.toLocaleString('en-IN')} Indian companies`} lead={<>The RBI adds up the accounts of {RBI.companies.toLocaleString('en-IN')} public limited companies. {RBI.period} is the latest full year it covers, so every dot here is {RBI.period} too. <a className="link" href={RBI.url} target="_blank" rel="noreferrer">Read the RBI figures</a></>}><div className="grid lg:grid-cols-3 gap-x-10 gap-y-12">
      <Strip c={c} title={(mineThen.growth ?? 0) >= RBI.salesGrowth.all ? 'Growing faster than average' : 'Growing slower than average'} values={same.map((x) => ({ c: x.c, v: x.d?.growth ?? null }))} avg={RBI.salesGrowth.all} unit="%" lo={-10} hi={70} note={`Sales growth in ${RBI.period}. Small dots are the other companies here.`} />
      <Strip c={c} title={mineThen.interestCover === null ? 'Paying interest' : mineThen.interestCover >= RBI.interestCover.all ? 'More able to pay interest' : 'Less able to pay interest'} values={same.map((x) => ({ c: x.c, v: x.d?.interestCover ?? null }))} avg={RBI.interestCover.all} unit="×" lo={-12} hi={20} note="Operating profit divided by interest. The RBI’s definition may differ slightly from ours." />
      <Strip c={c} title={de(mineThen && same.at(-1)!.y) === null ? 'Borrowing cannot be compared' : de(same.at(-1)!.y)! <= RBI.debtToEquity ? 'Borrowing less than average' : 'Borrowing more than average'} values={same.map((x) => ({ c: x.c, v: de(x.y) }))} avg={RBI.debtToEquity} unit="%" lo={0} hi={100} note={de(same.at(-1)!.y) === null ? 'Owners’ money is below zero, so debt cannot be measured against it.' : 'Loans as a share of owners’ money, leaving out leases.'} /></div></Section>}

    {o && r && <Section id="next" title={inFive! >= 90 ? 'It should be able to pay its interest in two years' : inFive! <= 10 ? `Paying its interest by ${o.years[1]} looks unlikely` : `It covers its interest in ${inFive} of 100 possible futures`} lead={<>A hundred possible versions of {o.years[1]}, built from surprises that really happened at {c.kind === 'startup' ? 'the startups' : 'the established companies'} on this site. <Link className="link" to="/outlook">How well this works</Link></>}>
      <Futures o={o} name={c.short} /><p className="text-lg mt-6 max-w-[60ch]">{r.kind === 'room' ? `Operating profit could fall ${Math.round(r.fall!)}% before it stopped covering the interest bill.` : r.kind === 'short' ? `It needs ₹${fmt(-r.points)} more profit from every ₹100 of sales just to cover its interest.` : `It has no operating profit after depreciation. It needs ₹${fmt(-r.points)} more from every ₹100 of sales to cover its interest.`}</p>
      <div className="grid lg:grid-cols-2 gap-5 mt-8"><div className="card p-5 sm:p-7 min-w-0"><h3 className="text-2xl">Sales, ₹ crore</h3><Fan labels={labels} past={ds.map((x) => x.revenue!)} o={o} pick="revenue" unit="cr" /></div><div className="card p-5 sm:p-7 min-w-0"><h3 className="text-2xl">Operating margin</h3><Fan labels={labels} past={ds.map((x) => x.ebitdaMargin!)} o={o} pick="margin" unit="%" /></div></div><p className="text-sm text-muted mt-3">The marigold area holds the middle half of the futures. An estimate, not a promise.</p></Section>}

    <Section id="fit" title={fitTitle(ft)} lead={<>A buyout loads debt onto the business it buys. This score asks if the accounts could take it. <Link className="link" to={`/buyout${q}`}>Test a price</Link></>}><FitDetail c={c} f={ft} /></Section>

    <Section id="history" title={`How it got here, ${labels[0]} to ${labels.at(-1)}`}><div className="grid lg:grid-cols-2 gap-5">
      <Chart title={salesStory(ds)} note="Sales and operating profit, ₹ crore" labels={labels} unit="cr" series={[{ name: 'Sales', data: ds.map((x) => x.revenue) }, { name: 'Operating profit (EBITDA)', data: ds.map((x) => x.ebitda) }]} />
      <Chart title={marginStory(ds)} note="Share of sales kept" labels={labels} unit="%" series={[{ name: 'Operating margin', kind: 'line', data: ds.map((x) => x.ebitdaMargin) }, { name: 'Net margin', kind: 'line', data: ds.map((x) => x.netMargin) }]} />
      <Chart title={cashStory(d)} note="Free cash flow is what is left after investment, ₹ crore" labels={labels} unit="cr" series={[{ name: 'Cash from operations', data: ds.map((x) => x.ocf) }, { name: 'Free cash flow', data: ds.map((x) => x.fcf) }]} />
      <Chart title={coverStory(d)} note="Operating profit divided by interest" labels={labels} unit="x" ref0={{ value: 1, label: 'Covers interest: 1×' }} series={[{ name: 'Interest cover', kind: 'line', data: ds.map((x) => x.interestCover) }]} />
      <Chart title={debtStory(d)} note="₹ crore" labels={labels} unit="cr" series={[{ name: 'Debt and leases', data: ds.map((x) => x.debt) }, { name: 'Owners’ money', data: ds.map((x) => x.equity) }]} />
      <Chart title={daysStory(d)} note="Days of sales or costs tied up at year end" labels={labels} unit="days" series={[{ name: 'Customers', kind: 'line', data: ds.map((x) => x.receivableDays) }, { name: 'Stock', kind: 'line', data: ds.map((x) => x.inventoryDays) }, { name: 'Suppliers', kind: 'line', data: ds.map((x) => x.payableDays) }]} />
    </div></Section>

    {!mine && <Section title="The business behind the numbers"><div className="grid md:grid-cols-2 gap-10 text-lg"><div><p>{c.about}</p><p className="mt-4">{c.ownership}</p></div>{cd.length > 0 && <ul className="grid gap-4">{cd.map((x) => <li key={x.id} className="grid grid-cols-[4rem_1fr] gap-4"><span className="poster text-2xl">{x.date.slice(0, 4)}</span><a className="link" href={x.sourceUrl} target="_blank" rel="noreferrer">{x.summary}</a></li>)}</ul>}</div></Section>}

    <Section id="proof" title="The proof" lead={`Reported figures in ₹ crore${mine ? '' : c.basis === 'standalone' ? ', for the company alone because it has no subsidiaries' : ', for the whole group'}. “Not found” means exactly that; it is never counted as zero.`}><Statement c={c} />
      {!mine && <><h3 className="text-xl mt-8">Source documents</h3><ul className="mt-2 grid gap-2">{c.sources.map((s) => <li key={s.id}><a className="link" href={s.url} target="_blank" rel="noreferrer">{s.title}</a> <span className="text-muted text-sm">{s.publisher}, read {s.retrieved}</span></li>)}</ul></>}</Section>
    </div>{!mine && <Band colour="sun" className="no-print"><div className="flex flex-wrap gap-8 items-end justify-between"><h2 className="h-sec max-w-[18ch]">Need a deeper look at {c.short}?</h2><div className="max-w-sm"><p className="text-lg">Ask for a written brief with peers, scenarios and sources.</p><AskLink topic="deep" company={c.short} className="btn mt-5 bg-night text-onnight border-night! hover:bg-neel!">Request an analysis <Arrow /></AskLink></div></div></Band>}
  </>
}
export const pct = (p: number) => p < 0.01 ? 'Under 1%' : p > 0.99 ? 'Over 99%' : `${Math.round(p * 100)}%`

function Statement({ c }: { c: Company }) {
  const [open, setOpen] = useState<{ m: Metric; l: string; fy: string } | null>(null)
  const y = c.years.find((x) => x.fy === open?.fy), f = open ? y?.values[open.m] : null, s = c.sources.find((x) => x.id === f?.src)
  const groups: [string, number, number][] = [['Profit and loss', 0, 11], ['Balance sheet', 11, 26], ['Cash flow', 26, 28]]
  return <><div className="card overflow-x-auto"><table className="w-full text-sm"><caption className="sr-only">Reported figures by year</caption><thead><tr><th className="text-left p-3 sticky left-0 bg-card">₹ crore</th>{c.years.map((x) => <th key={x.fy} className="text-right p-3 font-semibold">{x.fy}</th>)}</tr></thead>
    {groups.map(([g, a, b]) => <tbody key={g}><tr><th colSpan={c.years.length + 1} className="text-left p-3 pt-5 poster text-xl">{g}</th></tr>{ROWS.slice(a, b).filter(([m]) => c.years.some((x) => x.values[m])).map(([m, l]) => <tr key={m} className="border-t border-line"><td className="p-3 py-1 sticky left-0 bg-card min-w-36">{l}</td>{c.years.map((x) => { const v = get(x, m); return <td key={x.fy} className="text-right"><button className="num px-3 min-h-9 w-full text-right whitespace-nowrap hover:bg-paper" aria-label={`${l}, ${x.fy}: ${v ?? 'not found'}. Show source`} onClick={() => setOpen({ m, l, fy: x.fy })}>{v === null ? <span className="text-muted">Not found</span> : v.toLocaleString('en-IN', { maximumFractionDigits: 0 }).replace('-', '−')}</button></td> })}</tr>)}</tbody>)}</table></div>
    <p className="mt-3 min-h-12 text-sm" role="status">{open && f ? <><strong>{open.l}, {open.fy}: {cr(f.v, 2)}.</strong> {s?.url ? <a className="link" href={`${s.url}${f.page ? `#page=${f.page}` : ''}`} target="_blank" rel="noreferrer">{s.title}{f.page ? `, PDF page ${f.page}` : ''}</a> : s?.title}{f.note ? `. ${f.note}` : ''}</> : open ? 'This figure was not found in the source.' : 'Select any figure to open its source.'}</p></>
}
