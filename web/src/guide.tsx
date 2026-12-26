import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { metas } from 'virtual:articles'
import { brief, byId } from './data.ts'
import { askedAbout, GUIDES, toolFor } from './guides.tsx'
import { Tile } from './pages/articles.tsx'
import { Cards, Fold } from './phone/kit.tsx'
import { Read } from './phone/reads.tsx'
import { usePhone } from './phone/use-phone.ts'
import { TOOLS } from './tools.tsx'
import { biggest, industries, industryOf, pairName, pairs, pairsOf, type Pair } from './topics.ts'
import { Arrow } from './ui.tsx'

const TILES = ['bg-sun text-onsun', 'bg-neel text-white', 'bg-rani text-white']
const Block = ({ title, children }: { title: string; children: ReactNode }) => usePhone() ? <section className="px-5 mt-14"><h2 className="text-[2rem]">{title}</h2><div className="mt-5">{children}</div></section> : <section className="wrap pt-20"><h2 className="h-sec max-w-[20ch]">{title}</h2><div className="mt-9">{children}</div></section>

/** Questions that open one at a time. The answers are in the page from the start, so a search engine can read them. */
export function Asked({ title, list }: { title: string; list: [string, ReactNode][] }) {
  return usePhone() ? <Block title={title}>{list.map(([q, a]) => <Fold key={q} title={q}>{a}</Fold>)}</Block>
    : <section className="wrap pt-24 grid lg:grid-cols-[1fr_1.6fr] gap-x-16 gap-y-10"><h2 className="h-sec">{title}</h2><div>{list.map(([q, a]) => <details key={q} className="ask border-t-2 border-line last:border-b-2"><summary className="poster text-2xl sm:text-3xl py-6 flex justify-between gap-6 items-center">{q}<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" className="shrink-0"><path d="M11 2v18M2 11h18" stroke="currentColor" strokeWidth="3" /></svg></summary><p className="text-lg pb-7 max-w-[58ch]">{a}</p></details>)}</div></section>
}
function Steps({ title, steps }: { title: string; steps: [string, string][] }) {
  const phone = usePhone(), tile = ([t, p]: [string, string], i: number) => <div key={t} className={`on-colour rounded-[22px] p-6 sm:p-7 flex flex-col ${phone ? 'min-h-[17rem]' : 'min-h-[19rem]'} ${TILES[i]}`}><p className="poster text-7xl" aria-hidden="true">{i + 1}</p><h3 className="text-3xl mt-auto pt-8">{t}</h3><p className="mt-3 text-[1.05rem] leading-snug">{p}</p></div>
  return phone ? <section className="px-5 mt-14"><h2 className="text-[2rem] mb-5">{title}</h2><Cards label={title} wide={78}>{steps.map(tile)}</Cards></section> : <Block title={title}><div className="grid md:grid-cols-3 gap-5">{steps.map(tile)}</div></Block>
}
export function Reads({ title = 'Read more on this', slugs }: { title?: string; slugs: string[] }) {
  const phone = usePhone(), list = slugs.flatMap((s) => metas.find((m) => m.slug === s) ?? [])
  return !list.length ? null : <Block title={title}>{phone ? <ul>{list.map((a) => <Read key={a.slug} a={a} />)}</ul> : <div className="grid md:grid-cols-3 gap-5">{list.map((a) => <Tile key={a.slug} a={a} />)}</div>}</Block>
}
/** One comparison, as a tile split between its two companies. */
export const Versus = ({ p }: { p: Pair }) => <Link to={`/compare/${p.slug}`} aria-label={`Compare ${pairName(p)}`} className="press on-colour grid grid-cols-2 rounded-[22px] overflow-hidden text-white min-h-36 group">{([[p.a, p.sa, 'bg-neel'], [p.b, p.sb, 'bg-rani']] as const).map(([c, s, k]) => <span key={c.id} className={`${k} p-4 flex flex-col justify-between min-w-0`}><span className="font-semibold leading-tight group-hover:underline underline-offset-4">{brief(c)}</span><span className="poster text-5xl leading-none mt-5">{s ?? '–'}</span></span>)}</Link>
export const Pairs = ({ list, title }: { list: Pair[]; title: string }) => !list.length ? null : <Block title={title}><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{list.map((p) => <Versus key={p.slug} p={p} />)}</div><p className="text-sm text-muted mt-4">Numbers are health scores out of 100, for the same year on both sides.</p></Block>
export const Industries = ({ but, title = 'Browse by industry' }: { but?: string; title?: string }) => <Block title={title}><ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8">{industries.filter((i) => i.slug !== but).map((i) => <li key={i.slug} className="border-t-2 border-line"><Link to={`/industries/${i.slug}`} className="group flex items-center justify-between gap-4 py-4 min-h-14"><span><span className="poster text-2xl block group-hover:underline underline-offset-4">{i.name}</span><span className="block text-sm text-muted mt-1">{biggest(i).slice(0, 3).map(brief).join(', ')} and more</span></span><Arrow /></Link></li>)}</ul></Block>

function AboutCompany({ id }: { id: string }) {
  const c = byId(id), i = c && industryOf(c); if (!c || !i) return null
  const about = metas.filter((m) => m.companies.includes(id)).sort((a, b) => a.companies.length - b.companies.length).slice(0, 3).map((m) => m.slug), twin = pairsOf(id), near = biggest(i).filter((x) => x.id !== id).slice(0, 8)
  return <><Asked title={`${brief(c)}, in short`} list={askedAbout(c)} /><Pairs title="Side by side" list={twin} />
    <Block title={`Other ${i.kind} companies`}><ul className="flex flex-wrap gap-2.5">{near.map((x) => <li key={x.id}><Link className="pick inline-flex items-center" to={`/companies/${x.id}`}>{brief(x)}</Link></li>)}<li><Link className="pick inline-flex items-center gap-3 bg-ink text-paper border-ink!" to={`/industries/${i.slug}`}>Compare them all <Arrow /></Link></li></ul></Block>
    <Reads title={about.length ? `${brief(c)} in our articles` : 'Learn to read these figures'} slugs={about.length ? about : ['how-to-read-an-annual-report-india', 'signs-a-company-is-in-financial-trouble', 'roce-vs-roe']} /></>
}
function TryIt({ to }: { to: string }) {
  const t = TOOLS.find((x) => x[0] === to)!, phone = usePhone()
  return <section className={phone ? 'px-5 mt-12' : 'wrap pt-16'}><Link to={to} className="press on-colour group flex flex-wrap items-center justify-between gap-6 rounded-[24px] bg-neel text-white p-6 sm:p-9"><span><span className="block font-semibold">Try it with real accounts</span><span className="poster block text-4xl sm:text-5xl mt-2">{GUIDES[to].title.replace(/^How (to use )?(the |to )?/, '').replace(/ works$/, '').replace(/^./, (x) => x.toUpperCase())}</span><span className="block mt-3 opacity-90">{t[2].replace(/\w$/, '$&.')} Free, with nothing to sign up for.</span></span><Arrow /></Link></section>
}
/** What follows the main part of a page: answers, and the way to related pages. It is the same on every screen, in two layouts. */
export function After({ path }: { path: string }) {
  const p = path.replace(/(.)\/$/, '$1'), [, area, id] = p.split('/'), g = GUIDES[p]
  const body = g ? <><Steps title={g.title} steps={g.steps} /><Asked title="Common questions" list={g.asked} /><Reads slugs={g.reads} /></>
    : p === '/companies' ? <><Industries /><Pairs title="Often compared" list={pairs} /></>
    : area === 'companies' && id ? <AboutCompany id={id} />
    : area === 'articles' && id && toolFor(id) ? <TryIt to={toolFor(id)!} /> : null
  return body && <div className="after no-print pb-20 sm:pb-28">{body}</div>
}
