import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { Token, Tokens } from 'marked'
import { marked } from 'marked'
import { metas } from 'virtual:articles'
import { Poster } from '../art.tsx'
import { brief, byId } from '../data.ts'
import { Block, idOf, loadArticle, loaded, LOOK, mixed, plain, unescape, when } from '../pages/articles.tsx'
import { NotFound } from '../pages/missing.tsx'
import { SITE } from '../site.ts'
import { PageHead } from '../ui.tsx'
import { Choice, Part, Search, Sheet, Tabs } from './kit.tsx'
import { Read } from './reads.tsx'

export function PhoneArticles() {
  const topics = Object.keys(LOOK).filter((t) => metas.some((m) => m.topic === t)), [topic, setTopic] = useState('All'), [q, setQ] = useState(''), found = mixed.filter((m) => (topic === 'All' || m.topic === topic) && `${m.title} ${m.description} ${m.keywords.join(' ')}`.toLowerCase().includes(q.trim().toLowerCase())), lead = !q.trim() ? found[0] : undefined
  return <><PageHead art="contours" colour="night" title="Business, with real numbers" lead="Short reads on Indian companies, startups and private equity." />
    <div className="sticky top-0 z-20 bg-paper px-5 pt-[calc(12px+env(safe-area-inset-top))] pb-3"><Tabs label="Topic" items={['All', ...topics].map((t) => [t, t] as const)} on={topic} set={(t) => { setTopic(t); if (scrollY > 420) scrollTo({ top: 380, behavior: 'instant' }) }} /></div>
    <div className="px-5 pt-2"><Search q={q} set={setQ} hint="Search articles" />
      {lead && <Link to={`/articles/${lead.slug}`} className={`press on-colour relative overflow-hidden flex flex-col rounded-[28px] p-6 min-h-[23rem] mt-5 ${LOOK[lead.topic].tile}`}><Poster kind={LOOK[lead.topic].art} className="absolute bottom-0 right-0 h-40 w-[80%]" /><p className="relative text-sm font-semibold">{lead.topic} · {lead.minutes} min read</p><h2 className="relative text-[2.1rem] mt-3">{lead.title}</h2></Link>}
      <ul className="mt-3">{found.filter((m) => m !== lead).map((m) => <Read key={m.slug} a={m} />)}</ul>{!found.length && <p className="card p-5 mt-5">No article matches. Try a shorter word or another topic.</p>}</div></>
}

/** The article as a reading page: larger type, a list of parts one tap away, and nothing beside the text. */
export function PhoneArticle() {
  const { slug = '' } = useParams(), a = metas.find((m) => m.slug === slug), [, ready] = useState(''), [open, show] = useState(false), [on, mark] = useState(''), [past, setPast] = useState(false), head = useRef<HTMLDivElement>(null)
  useEffect(() => { let live = true; loadArticle(`/articles/${slug}`).then(() => live && ready(slug)); return () => { live = false } }, [slug])
  const body = loaded.get(slug), tokens: Token[] = body ? marked.lexer(body) : [], heads = tokens.filter((t): t is Tokens.Heading => t.type === 'heading' && t.depth === 2).map((h) => unescape(plain(h.tokens)))
  useEffect(() => { const el = head.current; if (!el) return; const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting)); io.observe(el); return () => io.disconnect() }, [slug])
  useEffect(() => { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) mark(e.target.id) }), { rootMargin: '-10% 0px -70% 0px' }); document.querySelectorAll('.phone-read h2[id]').forEach((h) => io.observe(h)); return () => io.disconnect() }, [slug, body])
  if (!a) return <NotFound />
  const { art, colour } = LOOK[a.topic], next = [...metas.filter((m) => m.slug !== slug && (m.topic === a.topic || m.companies.some((c) => a.companies.includes(c)))), ...metas.filter((m) => m.slug !== slug)].filter((m, i, l) => l.indexOf(m) === i).slice(0, 4)
  return <article><div className="reading" aria-hidden="true" /><div ref={head}><PageHead art={art} colour={colour} title={a.title} lead={a.description}><p className="mt-5 text-sm font-semibold">{a.topic} · {a.minutes} min read</p><p className="text-sm mt-0.5">By {SITE.owner}, <time dateTime={a.date}>{when(a.date)}</time></p></PageHead></div>
    {heads.length > 1 && <button type="button" className="contents-pill chip-dark" data-on={past || undefined} onClick={() => show(true)} aria-haspopup="dialog" tabIndex={past ? 0 : -1}><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 4h14M2 9h14M2 14h8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>Contents</button>}
    <div className="phone-read px-5 pt-8 text-[1.15rem] leading-[1.65] min-h-[60vh] [&>*:first-child]:mt-0">{body ? tokens.map((t, i) => <Block key={i} t={t} />) : <p className="text-muted">Loading the article.</p>}
      {a.companies.some(byId) && <aside className="mt-12"><p className="font-semibold text-base">Companies in this article</p><ul className="flex flex-wrap gap-2 mt-3 text-base">{a.companies.map(byId).map((c) => c && <li key={c.id}><Link className="tab inline-flex items-center" to={`/companies/${c.id}`}>{brief(c)}</Link></li>)}</ul></aside>}<p className="text-sm text-muted mt-8">This article is general education, not investment, legal or tax advice.</p></div>
    {next.length > 0 && <Part title="Read next"><ul>{next.map((m) => <Read key={m.slug} a={m} />)}</ul></Part>}
    <Sheet open={open} close={() => show(false)} title="In this article">{heads.map((t) => <Choice key={t} on={on === idOf(t)} pick={() => { show(false); setTimeout(() => document.getElementById(idOf(t))?.scrollIntoView(), 240) }}>{t}</Choice>)}</Sheet></article>
}
