import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as Touch, type ReactNode } from 'react'
import { brief, companies } from '../data.ts'
import { INDUSTRIES, LARGEST, listOf, MIX } from '../groups.tsx'
import type { Company } from '../lib/types.ts'
import { canMove, clamp } from '../motion.tsx'
import { cr } from '../ui.tsx'

/* The parts every phone page is built from. On a phone a thumb throws the page, and no script can keep up with the throw.
   So nothing here holds the page still while it scrolls: pages scroll down freely, and stories and charts are swiped sideways. */

export const Chevron = ({ turn = 0, size = 20 }: { turn?: number; size?: number }) => <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" style={{ transform: `rotate(${turn}deg)` }}><path d="m7.5 4 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
const Cross = () => <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="m4 4 12 12M16 4 4 16" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>

/* ---------- A sheet that slides up from the bottom. Drag it down, tap outside it or go back to close it. ---------- */
export function Sheet({ open, close, title, children, tall, sun }: { open: boolean; close: () => void; title: string; children: ReactNode; tall?: boolean; sun?: boolean }) {
  const box = useRef<HTMLDialogElement>(null), drag = useRef({ y: 0, t: 0, on: false }), [kept, keep] = useState(open)
  if (open && !kept) keep(true)
  useLayoutEffect(() => {
    const d = box.current; if (!d) return
    if (open) { if (!d.open) { d.style.transform = ''; d.showModal(); if (!d.contains(document.activeElement) || !(document.activeElement instanceof HTMLInputElement)) d.focus(); if (canMove()) d.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.9,.25,1)' }) } return }
    if (!d.open) return
    const shut = () => { d.close(); d.style.transform = ''; keep(false) }; if (!canMove()) { shut(); return }
    const a = d.animate([{ transform: d.style.transform || 'none' }, { transform: 'translateY(100%)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' }); let live = true
    a.finished.then(() => { a.cancel(); if (live) shut() }, () => {}); return () => { live = false; a.cancel() }
  }, [open, kept])
  const down = (e: Touch) => { if ((e.target as Element).closest('button')) return; drag.current = { y: e.clientY, t: e.timeStamp, on: true }; e.currentTarget.setPointerCapture(e.pointerId) }
  const move = (e: Touch) => { if (drag.current.on) box.current!.style.transform = `translateY(${Math.max(0, e.clientY - drag.current.y)}px)` }
  const up = (e: Touch) => {
    const g = drag.current, d = box.current!, by = e.clientY - g.y; if (!g.on) return; g.on = false
    if (by > 110 || (by > 30 && by / Math.max(1, e.timeStamp - g.t) > 0.5)) { close(); return }
    if (by > 0 && canMove()) d.animate([{ transform: d.style.transform }, { transform: 'none' }], { duration: 180, easing: 'ease-out' }); d.style.transform = ''
  }
  return <dialog ref={box} tabIndex={-1} className={`sheet ${tall ? 'sheet-tall' : ''} ${sun ? 'on-colour bg-[#ffb21f] text-[#170f3d]' : 'bg-paper text-ink'}`} aria-label={title} onCancel={(e) => { e.preventDefault(); close() }} onClose={() => { if (open) close() }} onClick={(e) => { if (e.target === box.current) close() }}>
    {kept && <><div className="sheet-top" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><span className="sheet-grip" aria-hidden="true" /><h2 className="text-2xl">{title}</h2><button type="button" className="round -mr-2" onClick={close} aria-label="Close"><Cross /></button></div>
      <div className="sheet-body">{children}</div></>}
  </dialog>
}

/* ---------- Sideways strips ---------- */
const smooth = (): ScrollBehavior => canMove() ? 'smooth' : 'auto'
/** Reports which item of a sideways strip is in the middle, as a number that moves smoothly with the finger. */
function useStrip(step: () => number, moved: (t: number) => void) {
  const ref = useRef<HTMLDivElement>(null), fresh = useRef({ step, moved })
  useLayoutEffect(() => { fresh.current = { step, moved } })
  useEffect(() => {
    const el = ref.current; if (!el) return; let frame = 0
    const read = () => { frame = 0; const s = fresh.current.step(); if (s) fresh.current.moved(el.scrollLeft / s) }, on = () => { frame ||= requestAnimationFrame(read) }
    el.addEventListener('scroll', on, { passive: true }); return () => { el.removeEventListener('scroll', on); cancelAnimationFrame(frame) }
  }, [])
  return ref
}
/** A strip of items with the middle one chosen. Swiping it, or tapping an item, changes the picture above or below. */
export function Reel({ n, at, set, width, item, label, className = '' }: { n: number; at: number; set: (i: number) => void; width: number; item: (i: number, on: boolean) => ReactNode; label: string; className?: string }) {
  const seen = useRef(at), ref = useStrip(() => width, (t) => { const i = Math.min(n - 1, Math.max(0, Math.round(t))); if (i !== seen.current) { seen.current = i; set(i) } })
  // A choice made elsewhere, such as in a list, brings its item to the middle.
  useLayoutEffect(() => { const el = ref.current; if (el && (seen.current !== at || el.scrollLeft === 0)) { seen.current = at; el.scrollTo({ left: at * width, behavior: 'instant' }) } }, [at, width, ref])
  const go = (i: number) => ref.current?.scrollTo({ left: i * width, behavior: smooth() })
  return <div ref={ref} role="group" aria-label={label} className={`swipe reel ${className}`} style={{ paddingInline: `calc(50% + 20px - ${width / 2}px)` }}>
    {Array.from({ length: n }, (_, i) => <button key={i} type="button" className="reel-item" style={{ width }} aria-pressed={i === at} onClick={() => go(i)} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) go(i) }}>{item(i, i === at)}</button>)}</div>
}
/** Cards side by side, with the edge of the next one showing. */
export function Cards({ children, label, wide = 84, dots = true, dark }: { children: ReactNode[]; label: string; wide?: number; dots?: boolean; dark?: boolean }) {
  const [on, set] = useState(0), ref = useStrip(() => { const [a, b] = ref.current!.children; return b ? (b as HTMLElement).offsetLeft - (a as HTMLElement).offsetLeft : 0 }, (t) => { const el = ref.current!; set(el.scrollLeft + el.clientWidth > el.scrollWidth - 4 ? children.length - 1 : Math.min(children.length - 1, Math.max(0, Math.round(t)))) })
  return <div><div ref={ref} role="group" aria-label={label} className="swipe gap-3 -mx-5 px-5 [scroll-padding-inline:20px]">{children.map((c, i) => <div key={i} className="snap-start shrink-0 flex *:w-full *:min-w-0" style={{ width: `min(${wide}%, 25rem)` }}>{c}</div>)}</div>
    {dots && children.length > 1 && <div className="flex justify-center gap-1.5 mt-5" aria-hidden="true">{children.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === on ? 'w-6 bg-sun' : `w-1.5 ${dark ? 'bg-onnight/30' : 'bg-ink/20'}`}`} />)}</div>}</div>
}
/** A picture that fills the screen and moves with a sideways swipe. The page itself still scrolls freely past it. */
export function Story({ label, cards, art, place = 'bottom', className = '', card = '' }: { label: string; cards: ReactNode[]; art: (t: number, W: number, H: number) => ReactNode; place?: 'top' | 'bottom'; className?: string; card?: string }) {
  const stage = useRef<HTMLDivElement>(null), [[W, H], size] = useState([390, 700]), [t, move] = useState(0), last = cards.length - 1, on = Math.min(last, Math.round(t))
  const ref = useStrip(() => ref.current!.clientWidth, (x) => move(clamp(x / last) * last))
  useLayoutEffect(() => { const el = stage.current!, read = () => { if (el.clientWidth) size([el.clientWidth, el.clientHeight]) }, ro = new ResizeObserver(read); read(); ro.observe(el); return () => ro.disconnect() }, [])
  const go = (i: number) => ref.current!.scrollTo({ left: i * ref.current!.clientWidth, behavior: smooth() })
  return <section aria-label={label} className={`on-colour story ${className}`} ref={stage}><div className="absolute inset-0" aria-hidden="true">{art(t, W, H)}</div>
    <div ref={ref} className="swipe absolute inset-0" tabIndex={0} role="group" aria-label={`${label}, ${cards.length} parts, scrolls sideways`}>{cards.map((c, i) => <div key={i} className={`snap-center snap-always shrink-0 w-full flex ${place === 'top' ? 'items-start pt-14 px-5' : 'items-end pb-20 px-4'}`}><div className={`w-full max-w-xl mx-auto transition-opacity duration-300 ${card} ${i === on ? '' : 'opacity-40'}`}>{c}</div></div>)}</div>
    <div className="absolute inset-x-5 top-5 flex gap-1.5 pointer-events-none" aria-hidden="true">{cards.map((_, i) => <span key={i} className="h-1 grow rounded-full bg-current/25 overflow-hidden"><span className="block h-full rounded-full bg-current origin-left" style={{ transform: `scaleX(${clamp(t - i + 1)})` }} /></span>)}</div>
    <div className="absolute inset-x-4 bottom-4 flex items-center justify-between pointer-events-none"><button type="button" className={`story-step ${on ? '' : 'invisible'}`} onClick={() => go(on - 1)} aria-label="Previous part"><Chevron turn={180} /></button><button type="button" className="story-step" onClick={() => go(on === last ? 0 : on + 1)}>{on === last ? 'Start again' : on ? 'Next' : 'Swipe, or tap here'}<Chevron turn={on === last ? -90 : 0} /></button></div>
  </section>
}

/* ---------- Choices ---------- */
/** A row of choices where one is on. It scrolls sideways when it has to, and keeps the chosen one in view. */
export function Tabs<T extends string>({ items, on, set, label, className = '' }: { items: readonly (readonly [T, string])[]; on: T; set: (k: T) => void; label: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { const box = ref.current, b = box?.querySelector<HTMLElement>('[aria-pressed=true]'); if (box && b) box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: smooth() }) }, [on])
  return <div ref={ref} role="group" aria-label={label} className={`swipe free gap-2 relative -mx-5 px-5 ${className}`}>{items.map(([k, l]) => <button key={k} type="button" aria-pressed={k === on} onClick={() => set(k)} className={`tab ${k === on ? 'tab-on' : ''}`}>{l}</button>)}</div>
}
export const Tick = () => <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" className="shrink-0"><path d="m4 11.5 5 5L18.5 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
export const Choice = ({ on, pick, children }: { on: boolean; pick: () => void; children: ReactNode }) => <button type="button" aria-pressed={on} onClick={pick} className={`choice ${on ? 'font-semibold' : ''}`}><span className="grow">{children}</span>{on && <Tick />}</button>
/** The button that shows what is chosen and opens a list to change it. */
export const Opener = ({ label, value, open, className = '' }: { label: string; value: string; open: () => void; className?: string }) => <button type="button" onClick={open} aria-haspopup="dialog" className={`opener ${className}`}><span className="min-w-0"><span className="block text-xs opacity-75">{label}</span><span className="block font-semibold truncate">{value}</span></span><Chevron turn={90} /></button>
/** Which companies a chart shows, chosen from a list. */
export function useCrowd() {
  const [on, set] = useState(MIX), [open, show] = useState(false), list = useMemo(() => listOf(on), [on])
  return { on, list, picker: <><Opener label="Showing" value={on} open={() => show(true)} /><Sheet open={open} close={() => show(false)} title="Which companies?">{[MIX, ...INDUSTRIES].map((g) => <Choice key={g} on={g === on} pick={() => { set(g); show(false) }}>{g} <span className="text-muted font-normal">{listOf(g).length}</span></Choice>)}</Sheet></> }
}
export const matches = (c: Company, q: string) => `${c.name} ${c.short} ${c.ticker} ${c.sector} ${c.industry}`.toLowerCase().includes(q.trim().toLowerCase())
/** Picks one company, with a search box because there are many. */
export function PickCompany({ c, pick, extra, className }: { c: Company; pick: (id: string) => void; extra?: Company | null; className?: string }) {
  const [open, show] = useState(false), [q, setQ] = useState(''), all = extra ? [extra, ...companies] : companies, close = () => { show(false); setQ('') }, row = (x: Company) => <Choice key={x.id} on={x.id === c.id} pick={() => { pick(x.id); close() }}>{brief(x)}{x.id === 'yours' && ' (your file)'}</Choice>
  return <><Opener label="Company" value={brief(c)} open={() => show(true)} className={className} /><Sheet open={open} close={close} title="Choose a company" tall>
    <Search q={q} set={setQ} hint="Name or industry" />{q.trim() ? <div className="mt-3">{all.filter((x) => matches(x, q)).map(row)}{!all.some((x) => matches(x, q)) && <p className="py-6 text-muted">No company matches that.</p>}</div>
      : <><h3 className="text-lg mt-5 mb-1">Well known</h3>{(extra ? [extra, ...LARGEST] : LARGEST).map(row)}<h3 className="text-lg mt-6 mb-1">Everyone, A to Z</h3>{companies.map(row)}</>}</Sheet></>
}
export function Search({ q, set, hint, className = '', focus }: { q: string; set: (q: string) => void; hint: string; className?: string; focus?: boolean }) {
  const ref = useRef<HTMLInputElement>(null); useEffect(() => { if (focus) ref.current?.focus() }, [focus])
  return <label className={`searchbox ${className}`}><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="shrink-0"><circle cx="8.5" cy="8.5" r="5.8" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="m13 13 5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg><span className="sr-only">{hint}</span><input ref={ref} type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" placeholder={hint} value={q} onChange={(e) => set(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} /></label>
}

/* ---------- A control for a thumb: a wide track, a large handle, and buttons for one step at a time ---------- */
export function Dial({ label, value, set, min, max, step = 1, unit, help, still }: { label: string; value: number; set: (n: number) => void; min: number; max: number; step?: number; unit: string; help?: string; still?: number }) {
  const id = useId(), to = (n: number) => set(+Math.min(max, Math.max(min, n)).toFixed(2)), text = unit === '₹' ? cr(value) : `${value.toLocaleString('en-IN')}${unit}`, one = unit === '₹' ? Math.max(step, Math.round(max / 20)) : step
  const nudge = (by: number, l: string) => <button type="button" className="round border-2 border-line" aria-label={`${l} ${label}`} disabled={by < 0 ? value <= min : value >= max} onClick={() => to(value + by)}><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d={by < 0 ? 'M3 9h12' : 'M3 9h12M9 3v12'} stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg></button>
  return <div className="py-4 border-t-2 border-line first:border-0"><div className="flex items-end justify-between gap-3"><label htmlFor={id} className="leading-tight font-semibold">{label}{help && <span className="block text-sm font-normal text-muted mt-0.5">{help}</span>}</label><output htmlFor={id} className="poster text-2xl num whitespace-nowrap">{text}</output></div>
    <div className="flex items-center gap-3 mt-2">{nudge(-one, 'Lower')}<span className="relative grow"><input id={id} type="range" className="thumb" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} style={{ '--at': `${((value - min) / (max - min || 1)) * 100}%` } as React.CSSProperties} />{still !== undefined && still > min && still < max && <span className="absolute -bottom-0.5 w-0.5 h-1.5 bg-muted pointer-events-none" style={{ left: `calc(23px + (100% - 46px) * ${(still - min) / (max - min)})` }} aria-hidden="true" />}</span>{nudge(one, 'Raise')}</div></div>
}

/* ---------- Small things ---------- */
export const Fold = ({ title, children, open }: { title: ReactNode; children: ReactNode; open?: boolean }) => <details className="fold" open={open}><summary><span className="grow">{title}</span><Chevron turn={90} /></summary><div className="pb-6">{children}</div></details>
/** A heading and what it introduces, with room for a thumb around it. */
export const Part = ({ title, lead, children, id, className = '' }: { title?: ReactNode; lead?: ReactNode; children?: ReactNode; id?: string; className?: string }) => <section id={id} className={`px-5 pt-14 ${className}`}>{title && <h2 className="text-[2rem]">{title}</h2>}{lead && <p className="text-muted mt-3">{lead}</p>}{children && <div className={title || lead ? 'mt-6' : ''}>{children}</div>}</section>
/** A block of colour with round corners that reaches the edges of the screen. */
export const Slab = ({ colour, children, className = '' }: { colour: string; children: ReactNode; className?: string }) => <section className={`${colour} mt-14 rounded-[32px] px-5 py-12 overflow-hidden ${className}`}>{children}</section>
/** The first items of a long list. More are added as the reader reaches the end, so nothing long is drawn at once. */
export function useEndless<T>(all: T[], step: number) {
  const [n, set] = useState(step), end = useRef<HTMLDivElement>(null), more = n < all.length
  useEffect(() => { const el = end.current; if (!el || !more) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) set((k) => k + step) }, { rootMargin: '600px' }); io.observe(el); return () => io.disconnect() }, [more, step, n])
  return { shown: all.slice(0, n), end: more ? <div ref={end} className="py-6 text-center text-muted">Loading more</div> : null }
}
