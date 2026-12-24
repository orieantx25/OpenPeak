import { Component, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Link, NavLink, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { Footer } from './footer.tsx'
import { pageMeta } from './lib/seo.ts'
import { canMove } from './motion.tsx'
import { SITE } from './site.ts'
import { useStored } from './ui.tsx'
import { isReady, pageFor, ready } from './pages.ts'

const NAV = [['/overview', 'Overview'], ['/companies', 'Companies'], ['/startups', 'Startups'], ['/outlook', 'Outlook'], ['/turnaround', 'Turnaround'], ['/buyout', 'Buyout lab'], ['/deals', 'Deals'], ['/articles', 'Articles']]
/** If a page breaks, the reader gets a way forward instead of a blank screen. */
class Safe extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  render() { return this.state.broken ? <div className="wrap py-32"><h1 className="h-page max-w-[12ch]">This page did not load</h1><p className="text-lg mt-5 max-w-[46ch]">Something went wrong on our side. Reloading usually fixes it.</p><button className="btn btn-main mt-8" onClick={() => location.reload()}>Reload the page</button></div> : this.props.children }
}
export default function App() {
  const wanted = useLocation(), how = useNavigationType(), [shown, setShown] = useState(wanted), { pathname } = shown, [theme, setTheme] = useStored<'light' | 'dark'>('theme', 'light'), spots = useRef(new Map<string, number>()), [menu, setMenu] = useState(false), bar = useRef<HTMLDivElement>(null)
  // Pages change inside a view transition where the browser has one. Going back returns to the same place on the page.
  useLayoutEffect(() => {
    if (wanted === shown) return
    if (wanted.pathname === shown.pathname) { setShown(wanted); return }
    spots.current.set(shown.key, scrollY)
    const swap = () => { flushSync(() => setShown(wanted)); window.scrollTo({ top: how === 'POP' ? spots.current.get(wanted.key) ?? 0 : 0, behavior: 'instant' }) }
    let live = true
    const go = () => { if (!live) return; if (canMove() && 'startViewTransition' in document) document.startViewTransition(swap); else swap() }
    // If the page's code cannot be fetched, a normal page load gets the newest version of the site.
    if (isReady(wanted.pathname) && !wanted.pathname.startsWith('/articles/')) queueMicrotask(go); else ready(wanted.pathname).then(go, () => location.assign(wanted.pathname + wanted.search))
    return () => { live = false }
  }, [wanted, shown, how])
  // Pointing at a link fetches its page early, so it opens at once.
  useEffect(() => { const warm = (e: Event) => { const h = (e.target as Element).closest?.('a')?.getAttribute('href'); if (h && /^\/(?!\/)/.test(h)) void ready(h.split(/[?#]/)[0]).catch(() => {}) }; document.addEventListener('pointerover', warm, { passive: true }); document.addEventListener('focusin', warm); return () => { document.removeEventListener('pointerover', warm); document.removeEventListener('focusin', warm) } }, [])
  // The phone menu closes on Escape, on a tap outside it, and when the page changes.
  useEffect(() => { if (!menu) return; const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenu(false); bar.current?.querySelector<HTMLElement>('[aria-controls]')?.focus() } }, tap = (e: PointerEvent) => { if (!bar.current?.contains(e.target as Node)) setMenu(false) }; addEventListener('keydown', key); addEventListener('pointerdown', tap); return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', tap) } }, [menu])
  useEffect(() => { const m = pageMeta(pathname); document.title = m?.title ?? `Page not found | ${SITE.name}`; document.querySelector('meta[name=description]')?.setAttribute('content', m?.description ?? '') }, [pathname])
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  const Page = pageFor(pathname)
  return <>
    <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')!.focus() }} className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3">Skip to content</a>
    <header className="site-head sticky top-0 z-40 h-20 px-3 pt-3 pointer-events-none">
      <div ref={bar} className="nav-pill on-colour pointer-events-auto relative mx-auto w-full lg:w-fit h-14 rounded-full flex items-center gap-1 lg:gap-4 pl-4 pr-1.5">
        <Link to="/" className="poster text-[1.35rem] flex items-center gap-2 min-h-11 whitespace-nowrap mr-auto"><svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#4a42d0" /><circle cx="22" cy="10" r="4" fill="#ffb21f" /><path d="M2 27 12 10l6 9 3-4 9 12z" fill="#fff7e6" /></svg>{SITE.name}</Link>
        <nav id="main-menu" aria-label="Main" className={`max-lg:absolute max-lg:top-[4.1rem] max-lg:inset-x-0 max-lg:grid-cols-2 max-lg:gap-1 max-lg:p-3 max-lg:rounded-[28px] ${menu ? 'max-lg:grid' : 'max-lg:hidden'} lg:flex`}>
          {NAV.map(([to, l]) => <NavLink key={to} to={to} onClick={() => setMenu(false)} className={({ isActive }) => `relative isolate whitespace-nowrap min-h-11 flex items-center px-5 lg:px-3 xl:px-3.5 rounded-full text-lg lg:text-[.95rem] font-semibold transition-colors ${isActive ? 'text-[#170f3d]' : 'hover:bg-[#fff7e6]/12'}`}>{({ isActive }) => <>{isActive && <span className="nav-on absolute inset-0 -z-10 rounded-full bg-[#ffb21f]" aria-hidden="true" />}{l}</>}</NavLink>)}
        </nav>
        <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`${theme === 'dark' ? 'Light' : 'Dark'} mode`} className="size-11 shrink-0 grid place-items-center rounded-full bg-[#fff7e6]/12 hover:bg-[#fff7e6]/25 transition-colors"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">{theme === 'dark' ? <><circle cx="10" cy="10" r="4" fill="currentColor" /><path d="M10 1v2.5M10 16.5V19M1 10h2.5M16.5 10H19M3.6 3.6l1.8 1.8M14.6 14.6l1.8 1.8M3.6 16.4l1.8-1.8M14.6 5.4l1.8-1.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></> : <path d="M17 12.2A7.5 7.5 0 0 1 7.8 3a7.5 7.5 0 1 0 9.2 9.2Z" fill="currentColor" />}</svg></button>
        <button onClick={() => setMenu(!menu)} aria-expanded={menu} aria-controls="main-menu" className="lg:hidden min-h-11 px-5 rounded-full bg-[#ffb21f] text-[#170f3d] font-semibold">{menu ? 'Close' : 'Menu'}</button>
      </div>
    </header>
    <main id="main" tabIndex={-1} className="outline-none min-h-[70vh]">
      <Safe key={pathname}><Routes location={shown}>
        <Route path="/companies/:id" element={<Page />} /><Route path="/articles/:slug" element={<Page />} /><Route path="*" element={<Page />} />
      </Routes></Safe>
    </main>
    <Footer />
  </>
}
