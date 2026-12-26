import { Component, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { After } from './guide.tsx'
import { Footer } from './footer.tsx'
import { pageMeta } from './lib/seo.ts'
import { canMove } from './motion.tsx'
import { SITE } from './site.ts'
import { useStored } from './ui.tsx'
import { isReady, pageFor, ready } from './pages.ts'
import { isPhone, PhoneContext, phoneScreen } from './phone/use-phone.ts'
import { Nav } from './nav.tsx'
import { PhoneShell } from './phone/shell.tsx'

/** If a page breaks, the reader gets a way forward instead of a blank screen. */
class Safe extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  render() { return this.state.broken ? <div className="wrap py-32"><h1 className="h-page max-w-[12ch]">This page did not load</h1><p className="text-lg mt-5 max-w-[46ch]">Something went wrong on our side. Reloading usually fixes it.</p><button className="btn btn-main mt-8" onClick={() => location.reload()}>Reload the page</button></div> : this.props.children }
}
export default function App({ onPhone = false }: { onPhone?: boolean }) {
  const [phone, setPhone] = useState(onPhone)
  const wanted = useLocation(), how = useNavigationType(), [shown, setShown] = useState(wanted), { pathname } = shown, [theme, setTheme] = useStored<'light' | 'dark'>('theme', 'light'), spots = useRef(new Map<string, number>())
  // Pages change inside a view transition where the browser has one. Going back returns to the same place on the page.
  useLayoutEffect(() => {
    if (wanted === shown) return
    if (wanted.pathname === shown.pathname) { setShown(wanted); return }
    spots.current.set(shown.key, scrollY)
    const swap = () => { flushSync(() => setShown(wanted)); window.scrollTo({ top: how === 'POP' ? spots.current.get(wanted.key) ?? 0 : 0, behavior: 'instant' }) }
    let live = true
    const go = () => { if (!live) return; if (canMove() && 'startViewTransition' in document) document.startViewTransition(swap); else swap() }
    // If the page's code cannot be fetched, a normal page load gets the newest version of the site.
    if (isReady(wanted.pathname, phone) && !wanted.pathname.startsWith('/articles/')) queueMicrotask(go); else ready(wanted.pathname, phone).then(go, () => location.assign(wanted.pathname + wanted.search))
    return () => { live = false }
  }, [wanted, shown, how, phone])
  // Turning a tablet or resizing a window can cross from one layout to the other. The new one is shown once its code is here.
  useEffect(() => { const q = phoneScreen()!, on = () => { const now = isPhone(); void ready(shown.pathname, now).then(() => setPhone(now), () => {}) }; q.addEventListener('change', on); return () => q.removeEventListener('change', on) }, [shown.pathname])
  useLayoutEffect(() => { document.documentElement.toggleAttribute('data-phone', phone) }, [phone])
  // Pointing at a link fetches its page early, so it opens at once.
  useEffect(() => { const warm = (e: Event) => { const h = (e.target as Element).closest?.('a')?.getAttribute('href'); if (h && /^\/(?!\/)/.test(h)) void ready(h.split(/[?#]/)[0], phone).catch(() => {}) }; document.addEventListener('pointerover', warm, { passive: true }); document.addEventListener('focusin', warm); return () => { document.removeEventListener('pointerover', warm); document.removeEventListener('focusin', warm) } }, [phone])
  useEffect(() => { const m = pageMeta(pathname); document.title = m?.title ?? `Page not found | ${SITE.name}`; document.querySelector('meta[name=description]')?.setAttribute('content', m?.description ?? '') }, [pathname])
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  const Page = pageFor(pathname, phone), page = <main id="main" tabIndex={-1} className="outline-none min-h-[70vh]">
      <Safe key={pathname}><Routes location={shown}>
        <Route path="/companies/:id" element={<Page />} /><Route path="/articles/:slug" element={<Page />} /><Route path="/industries/:id" element={<Page />} /><Route path="/compare/:id" element={<Page />} /><Route path="*" element={<Page />} />
      </Routes><After path={pathname} /></Safe>
    </main>
  if (phone) return <PhoneContext value={true}><PhoneShell path={pathname} theme={theme} setTheme={setTheme}>{page}</PhoneShell></PhoneContext>
  return <>
    <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')!.focus() }} className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3">Skip to content</a>
    <Nav path={pathname} theme={theme} setTheme={setTheme} />
    {page}
    <Footer />
  </>
}
