import { marked, type Token, type Tokens } from 'marked'
import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { bodies, metas, type ArticleMeta } from 'virtual:articles'
import { Coins, Fan, Futures, Poster, States, type Art } from '../art.tsx'
import { Climb, Towers, Walk } from '../charts.tsx'
import { brief, byId, look } from '../data.ts'
import { cashWalk, profitWalk } from '../lib/analysis.ts'
import { deriveAll, health } from '../lib/finance.ts'
import { hundred, marginStory, salesStory } from '../lib/story.ts'
import { SITE } from '../site.ts'
import { FieldView, RaceView } from '../views.tsx'
import { Arrow, Band, Chart, fmt, PageHead } from '../ui.tsx'
import { NotFound } from './missing.tsx'

/* Topic decides the colour and the drawing, so readers can tell the kinds apart at a glance. */
export const LOOK: Record<string, { art: Art; tile: string; colour: 'sun' | 'neel' | 'rani' | 'night' }> = {
  'Basics': { art: 'range', tile: 'bg-sun text-onsun', colour: 'sun' }, 'Reading accounts': { art: 'contours', tile: 'bg-night text-onnight', colour: 'night' }, 'Private equity': { art: 'slabs', tile: 'bg-sun text-onsun', colour: 'sun' },
  'Turnarounds': { art: 'valley', tile: 'bg-neel text-white', colour: 'neel' }, 'Startups': { art: 'dawn', tile: 'bg-rani text-white', colour: 'rani' }, 'Company stories': { art: 'rings', tile: 'bg-sun text-onsun', colour: 'sun' },
}
export const when = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
export const Tile = ({ a, large }: { a: ArticleMeta; large?: boolean }) => <Link to={`/articles/${a.slug}`} className={`on-colour group relative overflow-hidden rounded-[22px] ${LOOK[a.topic].tile} flex flex-col p-6 sm:p-8 ${large ? 'min-h-[26rem] md:col-span-2' : 'min-h-[22rem]'}`}>
  <p className="text-sm font-semibold relative">{a.topic} · {a.minutes} min read</p><h2 className={`relative mt-3 ${large ? 'text-4xl sm:text-6xl max-w-[14ch]' : 'text-3xl max-w-[16ch]'}`}>{a.title}</h2>
  {large && <p className="relative mt-4 max-w-[38ch] text-lg">{a.description}</p>}
  <span className="mt-auto pt-24 relative font-semibold flex items-center gap-3">Read <span className="transition-transform group-hover:translate-x-1.5"><Arrow /></span></span><Poster kind={LOOK[a.topic].art} tile /></Link>

/* Newest first, with topics taking turns so that the wall of tiles stays varied. */
export const mixed = metas.map((m, i) => ({ m, turn: metas.slice(0, i).filter((x) => x.topic === m.topic).length })).sort((a, b) => a.turn - b.turn).map((x) => x.m)

export function Articles() {
  const topics = Object.keys(LOOK).filter((t) => metas.some((m) => m.topic === t)), [topic, setTopic] = useState('All'), [q, setQ] = useState('')
  const found = mixed.filter((m) => (topic === 'All' || m.topic === topic) && `${m.title} ${m.description} ${m.keywords.join(' ')}`.toLowerCase().includes(q.trim().toLowerCase()))
  return <><PageHead art="contours" colour="night" title="Business, explained with real numbers" lead="Short reads on Indian companies, startups and private equity. Figures come from published accounts and official sources.">
    <label className="block mt-8 max-w-md"><span className="sr-only">Search articles</span><input className="field w-full text-ink" type="search" placeholder="Search articles" value={q} onChange={(e) => setQ(e.target.value)} /></label></PageHead>
    <div className="wrap pt-10 pb-24"><div className="flex flex-wrap gap-2 mb-8" role="group" aria-label="Topic">{['All', ...topics].map((t) => <button key={t} className={`pick ${topic === t ? 'bg-ink text-paper border-ink!' : ''}`} aria-pressed={topic === t} onClick={() => setTopic(t)}>{t}</button>)}</div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">{found.map((a, i) => <Tile key={a.slug} a={a} large={i === 0 && found.length > 2} />)}</div>
      {!found.length && <p className="card p-6">{metas.length ? 'No article matches. Try a shorter word or another topic.' : 'Articles are on their way.'}</p>}</div></>
}

/* ---------- Markdown, drawn as React so nothing in a file can run as code ---------- */
export const plain = (t: Token[] = []): string => t.map((x) => 'tokens' in x && x.tokens ? plain(x.tokens) : 'text' in x ? x.text : '').join('')
export const idOf = (s: string) => s.toLowerCase().replace(/&\w+;|[^\w\s-]/g, '').trim().replace(/\s+/g, '-')
export const unescape = (s: string) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, k: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[k]!)
const inline = (ts: Token[] = []): ReactNode => ts.map((t, i) => {
  const kids = 'tokens' in t && t.tokens ? inline(t.tokens) : 'text' in t ? unescape(t.text) : t.raw
  if (t.type === 'strong') return <strong key={i}>{kids}</strong>
  if (t.type === 'em') return <em key={i}>{kids}</em>
  if (t.type === 'br') return <br key={i} />
  if (t.type === 'codespan') return <code key={i} className="bg-card px-1.5 rounded">{kids}</code>
  // A link to an article that is not here yet stays plain text.
  if (t.type === 'link' && t.href.startsWith('/articles/') && !bodies[t.href.slice(10)]) return <Fragment key={i}>{kids}</Fragment>
  if (t.type === 'link') return /^\/(?!\/)/.test(t.href) ? <Link key={i} className="link" to={t.href}>{kids}</Link> : /^https:\/\//.test(t.href) ? <a key={i} className="link" href={t.href} target="_blank" rel="noreferrer">{kids}</a> : <Fragment key={i}>{kids}</Fragment>
  return <Fragment key={i}>{kids}</Fragment>
})
export const Block = ({ t }: { t: Token }): ReactNode => {
  if (t.type === 'heading') { const H = (t as Tokens.Heading).depth <= 2 ? 'h2' : 'h3'; return <H id={idOf(plain(t.tokens))} className={`scroll-mt-24 ${H === 'h2' ? 'text-3xl sm:text-4xl mt-14 mb-4' : 'text-2xl mt-9 mb-3'}`}>{inline(t.tokens)}</H> }
  if (t.type === 'paragraph') { const m = t.raw.trim().match(/^\[\[\s*([a-z]+)(?:\s+([a-z0-9-]+))?\s*\]\]$/); return m ? <Live kind={m[1]} id={m[2]} /> : <p className="my-5">{inline(t.tokens)}</p> }
  if (t.type === 'text') return <>{t.tokens ? inline(t.tokens) : unescape(t.text)}</>
  if (t.type === 'blockquote') return <blockquote className="poster text-3xl leading-tight my-10 pl-6 border-l-8 border-sun [&_p]:my-0">{t.tokens?.map((x, i) => <Block key={i} t={x} />)}</blockquote>
  if (t.type === 'list') { const l = t as Tokens.List, items = l.items.map((it, i) => <li key={i} className="my-2 pl-1.5">{it.tokens.map((x, k) => <Block key={k} t={x} />)}</li>); return l.ordered ? <ol className="list-decimal pl-6 my-5 marker:font-bold">{items}</ol> : <ul className="list-disc pl-6 my-5 marker:text-rani">{items}</ul> }
  if (t.type === 'table') { const b = t as Tokens.Table; return <div className="card overflow-x-auto my-8"><table className="w-full text-left text-base"><thead><tr>{b.header.map((h, i) => <th key={i} className="p-3.5 font-semibold" style={{ textAlign: b.align[i] ?? undefined }}>{inline(h.tokens)}</th>)}</tr></thead><tbody>{b.rows.map((r, i) => <tr key={i} className="border-t border-line">{r.map((x, k) => <td key={k} className="p-3.5 num" style={{ textAlign: b.align[k] ?? undefined }}>{inline(x.tokens)}</td>)}</tr>)}</tbody></table></div> }
  return t.type === 'hr' ? <hr className="my-10 border-line border-t-2" /> : t.type === 'space' ? null : <p className="my-5">{t.raw}</p>
}
/** A chart from the site, dropped into an article with a line such as [[coins swiggy]]. It always shows today's data. */
function Live({ kind, id }: { kind: string; id?: string }) {
  const c = byId(id), wrap = (title: string, x: ReactNode) => <figure className="my-10 lg:-mr-24"><figcaption className="poster text-2xl sm:text-3xl mb-5">{title}</figcaption>{x}</figure>
  if (kind === 'field') return wrap('Growth against profit', <FieldView />)
  if (kind === 'race') return <div className="my-10 lg:-mr-24"><RaceView first={id} /></div>
  if (kind === 'states') return wrap('Recognised startups by state', <States />)
  if (!c) return null
  const ds = deriveAll(c), y = c.years.at(-1)!, l = ds.map((d) => d.fy), n = brief(c)
  if (kind === 'coins') { const h = hundred(y); return wrap(h && h.kept < 0 ? `${n} spends ₹${h.total} for every ₹100 it earns` : `Where ${n}’s ₹100 goes`, <Coins c={c} />) }
  if (kind === 'sales') return <div className="my-10"><Chart title={`${n}: ${salesStory(ds)}`} labels={l} unit="cr" series={[{ name: 'Sales', data: ds.map((d) => d.revenue) }, { name: 'Operating profit (EBITDA)', data: ds.map((d) => d.ebitda) }]} /></div>
  if (kind === 'margin') return <div className="my-10"><Chart title={`${n}: ${marginStory(ds)}`} labels={l} unit="%" series={[{ name: 'Operating margin', kind: 'line', data: ds.map((d) => d.ebitdaMargin) }, { name: 'Net margin', kind: 'line', data: ds.map((d) => d.netMargin) }]} /></div>
  const w = kind === 'profit' ? profitWalk(y) : kind === 'cash' ? cashWalk(ds.at(-1)!, y) : null; if (w) return wrap(`${n} in ${y.fy}: from ${kind === 'profit' ? 'sales to net profit' : 'operating profit to spare cash'}, ₹ crore`, <Walk steps={w} />)
  if (kind === 'balance') return wrap(`What ${n} owns and owes, ₹ crore`, <Towers c={c} />)
  if (kind === 'score') return wrap(`${n}’s health score: ${health(ds).score}`, <Climb ds={ds} />)
  const o = kind === 'outlook' ? look(c) : null
  return o && wrap(`${n} covers its interest in ${Math.round(o.covers * 100)} of 100 possible futures`, <><Futures o={o} name={n} /><Fan labels={l} past={ds.map((d) => d.ebitdaMargin!)} o={o} pick="margin" unit="%" /><p className="text-sm text-muted">Operating margin was {fmt(ds.at(-1)!.ebitdaMargin, '%')} in {y.fy}. An estimate, not a promise.</p></>)
}

export const loaded = new Map<string, string>()
/** Fetches an article's text ahead of drawing it, so the first page view has no gap. */
export const loadArticle = async (path: string) => { const slug = path.match(/^\/articles\/([\w-]+)/)?.[1]; if (slug && bodies[slug] && !loaded.has(slug)) loaded.set(slug, (await bodies[slug]()).default) }
export function Article() {
  const { slug = '' } = useParams(), a = metas.find((m) => m.slug === slug), [, ready] = useState('')
  useEffect(() => { let live = true; loadArticle(`/articles/${slug}`).then(() => live && ready(slug)); return () => { live = false } }, [slug])
  if (!a) return <NotFound />
  const body = loaded.get(slug), tokens: Token[] = body ? marked.lexer(body) : [], heads = tokens.filter((t): t is Tokens.Heading => t.type === 'heading' && t.depth === 2), { art, colour } = LOOK[a.topic]
  const next = [...metas.filter((m) => m.slug !== slug && (m.topic === a.topic || m.companies.some((c) => a.companies.includes(c)))), ...metas.filter((m) => m.slug !== slug)].filter((m, i, l) => l.indexOf(m) === i).slice(0, 3)
  return <article><div className="reading" aria-hidden="true" />
    <PageHead art={art} colour={colour} title={a.title} lead={a.description} small><p className="mt-7 font-semibold"><Link className="link" to="/articles">Articles</Link> · {a.topic} · {a.minutes} min read</p><p className="mt-1">By {SITE.owner}, <time dateTime={a.date}>{when(a.date)}</time></p></PageHead>
    <div className="wrap grid lg:grid-cols-[15rem_minmax(0,42rem)] gap-x-20 pt-12 pb-20 items-start">
      {heads.length > 1 ? <nav aria-label="In this article" className="min-w-0 lg:sticky lg:top-24 mb-6 lg:mb-0"><p className="font-semibold mb-2">In this article</p><ol className="grid gap-1.5 text-[.95rem]">{heads.map((h) => { const t = unescape(plain(h.tokens)); return <li key={t}><a className="text-muted hover:text-ink hover:underline underline-offset-4" href={`#${idOf(t)}`} onClick={(e) => { e.preventDefault(); document.getElementById(idOf(t))?.scrollIntoView() }}>{t}</a></li> })}</ol></nav> : <div />}
      <div className="min-w-0 text-[1.13rem] leading-[1.68] min-h-[60vh] [&>*:first-child]:mt-0">{body ? tokens.map((t, i) => <Block key={i} t={t} />) : <p className="text-muted">Loading the article.</p>}
        {a.companies.some(byId) && <aside className="mt-14 border-t-2 border-ink pt-5"><p className="font-semibold">Companies in this article</p><ul className="flex flex-wrap gap-2 mt-3">{a.companies.map(byId).map((c) => c && <li key={c.id}><Link className="pick inline-flex items-center" to={`/companies/${c.id}`}>{brief(c)}</Link></li>)}</ul></aside>}
        <p className="text-sm text-muted mt-8">This article is general education, not investment, legal or tax advice.</p></div></div>
    {next.length > 0 && <Band colour="tint"><h2 className="h-sec">Read next</h2><div className="grid md:grid-cols-3 gap-5 mt-8">{next.map((m) => <Tile key={m.slug} a={m} />)}</div></Band>}</article>
}
