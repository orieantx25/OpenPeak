import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ask } from './contact.tsx'
import { LabMark, Lockup } from './lab.tsx'
import { SITE } from './site.ts'
import { Drawing, TOOLS } from './tools.tsx'

const ITEM = 'relative isolate whitespace-nowrap min-h-11 flex items-center gap-1.5 px-4 rounded-full text-[.98rem] font-semibold transition-colors'
const look = (on: boolean) => `${ITEM} ${on ? 'text-[#170f3d]' : 'hover:bg-[#fff7e6]/12'}`
const Lit = () => <span className="nav-on absolute inset-0 -z-10 rounded-full bg-[#ffb21f]" aria-hidden="true" />
/** On the dark panel, the two pale tiles and the night one need colours of their own. */
const TILE: Record<string, string> = { '/turnaround': 'bg-[#8f89ff] text-[#170f3d]', '/deals': 'bg-[#fff7e6] text-[#170f3d]', '/your-company': 'bg-[#fff7e6]/14 text-[#fff7e6]' }

/** Four places in a pill. The six tools share one panel, so the bar stays quiet. */
export function Nav({ path, theme, setTheme }: { path: string; theme: 'light' | 'dark'; setTheme: (t: 'light' | 'dark') => void }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), knob = useRef<HTMLButtonElement>(null), inside = [...TOOLS.map(([to]) => to), '/method'].includes(path), shut = () => setOpen(false)
  // The panel closes on Escape, on a press outside it, and when the keyboard leaves it.
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { shut(); knob.current?.focus() } }, out = (e: Event) => { if (!box.current?.contains(e.target as Node)) shut() }
    addEventListener('keydown', key); addEventListener('pointerdown', out); addEventListener('focusin', out); return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', out); removeEventListener('focusin', out) }
  }, [open])
  const place = (to: string, l: string) => <NavLink to={to} onClick={shut} className={({ isActive }) => look(isActive && !open)}>{({ isActive }) => <>{isActive && !open && <Lit />}{l}</>}</NavLink>
  return <header className="site-head sticky top-0 z-40 h-20 px-3 pt-3 pointer-events-none">
    <div className="nav-pill on-colour pointer-events-auto relative mx-auto w-fit h-14 rounded-full flex items-center gap-3 lg:gap-8 pl-4 pr-1.5">
      <Link to="/" onClick={shut} className="poster text-[1.35rem] flex items-center gap-2.5 min-h-11 whitespace-nowrap"><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#4a42d0" /><circle cx="22" cy="10" r="4" fill="#ffb21f" /><path d="M2 27 12 10l6 9 3-4 9 12z" fill="#fff7e6" /></svg><Lockup /></Link>
      <nav aria-label="Main" className="flex items-center gap-1">
        {place('/overview', 'Overview')}{place('/companies', 'Companies')}
        <div ref={box}>
          <button ref={knob} type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="tools" className={look(open || inside)}>{(open || inside) && <Lit />}Tools<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}><path d="m3 5 4 4 4-4" /></svg></button>
          <div id="tools" hidden={!open} className="tools-panel absolute top-[4.1rem] left-1/2 -translate-x-1/2 w-[min(40rem,calc(100vw-24px))] rounded-[28px] p-3">
            <ul className="grid grid-cols-2 gap-1">{TOOLS.map(([to, l, what, tile, d]) => <li key={to}><Link to={to} onClick={shut} aria-current={path === to ? 'page' : undefined} className="tool flex items-center gap-4 p-3 rounded-[20px] hover:bg-[#fff7e6]/10 aria-[current]:bg-[#fff7e6]/10 transition-colors"><span className={`tool-tile size-13 shrink-0 grid place-items-center rounded-2xl ${TILE[to] ?? tile}`}><Drawing d={d} size={26} /></span><span><span className="poster text-xl block leading-tight">{l}</span><span className="block text-sm opacity-80 mt-0.5">{what}</span></span></Link></li>)}</ul>
            <div className="flex items-center justify-between mt-2 pt-2 px-3 border-t border-[#fff7e6]/15 text-sm font-semibold"><Link to="/method" onClick={shut} className="min-h-11 inline-flex items-center hover:text-[#ffb21f] transition-colors">Method and sources</Link><button type="button" onClick={() => { shut(); ask('deep') }} className="min-h-11 inline-flex items-center hover:text-[#ffb21f] transition-colors">Ask us for an analysis</button></div>
          </div>
        </div>
        {place('/articles', 'Articles')}
      </nav>
      <div className="flex items-center"><a href={SITE.ownerUrl} target="_blank" rel="noopener" aria-label={`${SITE.owner}, opens in a new tab`} title={SITE.owner} className="size-11 shrink-0 grid place-items-center rounded-full opacity-80 hover:opacity-100 hover:bg-[#fff7e6]/12 transition"><LabMark size={24} /></a>
      <button type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`${theme === 'dark' ? 'Light' : 'Dark'} mode`} className="size-11 shrink-0 grid place-items-center rounded-full hover:bg-[#fff7e6]/12 transition-colors"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">{theme === 'dark' ? <><circle cx="10" cy="10" r="4" fill="currentColor" /><path d="M10 1v2.5M10 16.5V19M1 10h2.5M16.5 10H19M3.6 3.6l1.8 1.8M14.6 14.6l1.8 1.8M3.6 16.4l1.8-1.8M14.6 5.4l1.8-1.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></> : <path d="M17 12.2A7.5 7.5 0 0 1 7.8 3a7.5 7.5 0 1 0 9.2 9.2Z" fill="currentColor" />}</svg></button></div>
    </div>
  </header>
}
