import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { metas } from 'virtual:articles'
import { ask, ContactForm, Socials, type Asked } from '../contact.tsx'
import { brief, companies } from '../data.ts'
import { Name } from '../footer.tsx'
import { LARGEST } from '../groups.tsx'
import { deriveAll, health } from '../lib/finance.ts'
import { LabCredit, Lockup } from '../lab.tsx'
import type { Company } from '../lib/types.ts'
import { SITE } from '../site.ts'
import { TOOLS } from '../tools.tsx'
import { industries, pairName, pairs } from '../topics.ts'
import { tone } from '../ui.tsx'
import { Chevron, matches, Search, Sheet } from './kit.tsx'

const Mark = ({ size = 26 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#4a42d0" /><circle cx="22" cy="10" r="4" fill="#ffb21f" /><path d="M2 27 12 10l6 9 3-4 9 12z" fill="#fff7e6" /></svg>
const ICON: Record<string, ReactNode> = {
  Home: <path d="M2.5 20 9 8.5l4 6 2.4-3.2L21.5 20ZM17.4 7.6a2.4 2.4 0 1 1 0-.1" />,
  Companies: <path d="M4 20V11M9.3 20V4M14.7 20v-6.5M20 20V8" />,
  Learn: <path d="M12 6.5C9.5 4.6 6.500 4.300 3 4.800v13.400c3.500-.5 6.500-.2 9 1.700 2.500-1.900 5.500-2.200 9-1.700V4.800c-3.500-.5-6.500-.2-9 1.700Zm0 0v13.400" />,
  Menu: <path d="M4 7h16M4 12h16M4 17h10" />,
}
const Icon = ({ name }: { name: string }) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICON[name]}</svg>

const Row = ({ c, go }: { c: Company; go: () => void }) => { const h = health(deriveAll(c)); return <Link to={`/companies/${c.id}`} onClick={go} className="choice"><span className={`poster text-2xl w-9 num ${tone(h.band)}`}>{h.score ?? '–'}</span><span className="grow min-w-0"><span className="block font-semibold truncate">{brief(c)}</span><span className="block text-sm text-muted truncate">{c.sector}</span></span><Chevron /></Link> }
const PLACES: [string, string, string][] = [...TOOLS.map(([to, l, d]) => [to, l, d] as [string, string, string]), ['/method', 'Method and sources', 'How every score is worked out'], ['/about', `About ${SITE.name}`, 'Who makes it, and how'], ...industries.map((i) => [`/industries/${i.slug}`, i.name, 'Industry'] as [string, string, string]), ...pairs.map((p) => [`/compare/${p.slug}`, pairName(p), 'Side by side'] as [string, string, string])]
function Finder({ go }: { go: () => void }) {
  const [q, setQ] = useState(''), t = q.trim().toLowerCase(), found = t ? companies.filter((c) => matches(c, t)).sort((a, b) => +brief(b).toLowerCase().startsWith(t) - +brief(a).toLowerCase().startsWith(t)).slice(0, 12) : LARGEST.filter((_, i) => i % 7 < 4)
  const pages = t ? PLACES.filter(([, l, d]) => `${l} ${d}`.toLowerCase().includes(t)) : [], reads = t ? metas.filter((m) => `${m.title} ${m.keywords.join(' ')}`.toLowerCase().includes(t)).slice(0, 6) : [], line = (to: string, l: string, d: string) => <Link key={to} to={to} onClick={go} className="choice"><span className="grow min-w-0"><span className="block font-semibold leading-snug">{l}</span><span className="block text-sm text-muted">{d}</span></span><Chevron /></Link>
  return <><Search q={q} set={setQ} hint="Company, page or topic" focus />
    {found.length > 0 && <><h3 className="text-lg mt-6 mb-1">{t ? 'Companies' : 'Well known'}</h3>{found.map((c) => <Row key={c.id} c={c} go={go} />)}</>}
    {pages.length > 0 && <><h3 className="text-lg mt-6 mb-1">Pages</h3>{pages.map((p) => line(...p))}</>}{reads.length > 0 && <><h3 className="text-lg mt-6 mb-1">Articles</h3>{reads.map((m) => line(`/articles/${m.slug}`, m.title, `${m.topic}, ${m.minutes} min read`))}</>}
    {t && !found.length && !pages.length && !reads.length && <p className="py-8 text-muted">Nothing matches “{q.trim()}”. Try a shorter word.</p>}</>
}

/** Everything around a phone page: a mark at the top that scrolls away, and a bar for the thumb that stays. */
export function PhoneShell({ path, theme, setTheme, children }: { path: string; theme: 'light' | 'dark'; setTheme: (t: 'light' | 'dark') => void; children: ReactNode }) {
  const [open, show] = useState<'menu' | 'search' | 'ask' | null>(null), [given, give] = useState<Asked>({ topic: 'deep', company: '' }), [away, hide] = useState(false), go = useNavigate(), first = useLocation().key === 'default', close = () => show(null)
  const reading = path.startsWith('/articles/'), deep = reading || path.startsWith('/companies/')
  useEffect(() => { const f = (e: Event) => { give({ ...(e as CustomEvent<Asked>).detail }); show('ask') }; addEventListener('ask', f); return () => removeEventListener('ask', f) }, [])
  // While reading an article the bar steps aside on the way down and returns on the way up.
  useEffect(() => {
    const short = matchMedia('(max-height:500px)'); let last = scrollY, sum = 0
    const on = () => { const y = scrollY; if (!reading && !short.matches) { last = y; hide(false); return } const d = y - last; last = y; if (y < 80) { hide(false); return } sum = Math.sign(d) === Math.sign(sum) ? sum + d : d; if (sum > 40) hide(true); else if (sum < -24) hide(false) }
    addEventListener('scroll', on, { passive: true }); return () => { removeEventListener('scroll', on); hide(false) }
  }, [reading, path])
  const tab = (on: boolean) => `bar-item ${on ? 'bar-on' : ''}`, face = (l: string) => <><span className="bar-face"><Icon name={l} /></span><span>{l}</span></>
  return <>
    <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')!.focus() }} className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3">Skip to content</a>
    <header className="phone-top">{deep ? <button type="button" className="chip-dark px-3 pr-4 gap-1" onClick={() => first ? go(reading ? '/articles' : '/companies') : go(-1)}><Chevron turn={180} />Back</button> : <Link to="/" className="chip-dark poster text-lg gap-2 pl-2.5 pr-4"><Mark size={30} /><Lockup /></Link>}</header>
    {children}
    <PhoneFooter />
    <nav aria-label="Main" className="phone-bar on-colour site-head" data-away={away || undefined}>
      <NavLink to="/overview" className={({ isActive }) => tab(isActive || path === '/')}>{face('Home')}</NavLink><NavLink to="/companies" className={({ isActive }) => tab(isActive)}>{face('Companies')}</NavLink>
      <button type="button" className="bar-search" onClick={() => show('search')} aria-haspopup="dialog" aria-label="Search"><svg width="26" height="26" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.6" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="m12.800 12.800 4.700 4.700" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg></button>
      <NavLink to="/articles" className={({ isActive }) => tab(isActive)}>{face('Learn')}</NavLink><button type="button" className={tab([...TOOLS.map((t) => t[0]), '/method'].includes(path))} onClick={() => show('menu')} aria-haspopup="dialog">{face('Menu')}</button>
    </nav>
    <Sheet open={open === 'search'} close={close} title="Search" tall><Finder go={close} /></Sheet>
    <Sheet open={open === 'menu'} close={close} title="Everything here">
      <div className="grid grid-cols-2 gap-2.5">{TOOLS.map(([to, l, d, k]) => <Link key={to} to={to} onClick={close} className={`press rounded-[20px] p-4 min-h-24 flex flex-col justify-between ${k}`}><span className="poster text-[1.35rem]">{l}</span><span className="text-sm leading-snug">{d}</span></Link>)}</div>
      <div className="mt-4"><button type="button" role="switch" aria-checked={theme === 'dark'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="choice"><span className="grow">Dark mode</span><span className="switch" data-on={theme === 'dark' || undefined} aria-hidden="true" /></button>
        <Link to="/method" onClick={close} className="choice"><span className="grow">Method and sources</span><Chevron /></Link><button type="button" className="choice" onClick={() => { close(); setTimeout(() => ask('deep'), 260) }}><span className="grow">Ask us for an analysis</span><Chevron /></button><Link to="/about" onClick={close} className="choice"><span className="grow">About {SITE.name}</span><Chevron /></Link><LabCredit className="mt-4 text-sm text-muted" /></div></Sheet>
    <Sheet open={open === 'ask'} close={close} title="Tell us what you need" tall sun><ContactForm given={given} /></Sheet>
  </>
}

const LINKS = [['/method', 'Method and sources'], ['/about', 'About'], ['/privacy', 'Privacy'], ['/terms', 'Terms of use']]
function PhoneFooter() {
  return <footer className="on-colour relative overflow-hidden bg-night text-onnight mt-16 rounded-t-[32px] px-5 pt-12 pb-[calc(var(--bar)+24px)]">
    <div className="absolute inset-x-0 bottom-0 h-96" style={{ background: 'radial-gradient(90% 70% at 50% 100%,#d81e5b66,#4a42d04d 48%,transparent 78%)' }} aria-hidden="true" />
    <div className="relative"><h2 className="text-[2.5rem]">Tell us what you need</h2><p className="mt-4">Ask for a detailed analysis of any Indian company, have your own business looked at, or tell us what to build next.</p>
      <button type="button" className="press mt-6 w-full min-h-14 rounded-full bg-[#ffb21f] text-[#170f3d] font-semibold text-lg" onClick={() => ask('deep')} aria-haspopup="dialog">Write to us</button>
      <div className="mt-8"><Socials /></div>
      <ul className="grid grid-cols-[1.4fr_1fr] gap-x-6 mt-8 border-t-2 border-onnight/15 pt-3 text-sm font-semibold">{LINKS.map(([to, l]) => <li key={to}><Link className="inline-flex items-center min-h-11" to={to}>{l}</Link></li>)}</ul>
      <p className="mt-3 text-sm opacity-85">Research and education only, not investment, legal or restructuring advice. Figures come from published company reports and can contain errors, so check the linked source before relying on one.</p><div className="mt-2 text-sm flex flex-wrap items-center justify-between gap-x-6"><LabCredit /><span>© 2026</span></div></div>
    <div className="relative mt-8 -mx-2"><Name /></div>
  </footer>
}
