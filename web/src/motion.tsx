import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'

/** False on the server, on old browsers and for people who ask for less motion. Everything then shows its finished state. */
export const canMove = () => typeof window !== 'undefined' && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches

/** Progress between two points, eased, from 0 to 1. */
export const clamp = (v: number) => Math.min(1, Math.max(0, v)), part = (p: number, a: number, b: number) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t) }

/** Marks an element `wait` before it is first seen and `seen` after. The CSS draws the marks inside it in between. */
export function useSeen(ref: RefObject<Element | null>, then?: () => void) {
  const go = useRef(then)
  useLayoutEffect(() => { go.current = then })
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return
    if (!canMove()) { go.current?.(); return }
    el.classList.add('wait')
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); el.classList.add('seen'); go.current?.() }, { rootMargin: '0px 0px -12% 0px' })
    io.observe(el); return () => io.disconnect()
  }, [ref])
}
export function Seen({ children, className }: { children: ReactNode; className?: string }) { const ref = useRef<HTMLDivElement>(null); useSeen(ref); return <div ref={ref} className={className}>{children}</div> }

/** Counts the first number in a text up from zero. Screen readers always get the final text. */
export function Count({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useSeen(ref, () => {
    const el = ref.current, m = text.match(/[\d,]+(\.\d+)?/); if (!el || !m || !canMove()) return
    const end = +m[0].replaceAll(',', ''), d = m[1] ? m[1].length - 1 : 0, t0 = performance.now()
    const tick = (t: number) => { const k = Math.min(1, (t - t0) / 1100), v = end * (1 - Math.pow(1 - k, 4)); el.textContent = k === 1 ? text : text.replace(m[0], v.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d })); if (k < 1 && el.isConnected) requestAnimationFrame(tick) }
    requestAnimationFrame(tick)
  })
  return <><span className="sr-only">{text}</span><span ref={ref} aria-hidden="true">{text}</span></>
}

/** How far a tall section has been scrolled through, from 0 to 1, in `steps` steps. */
export function useScrub(steps: number) {
  const ref = useRef<HTMLDivElement>(null), [p, set] = useState(0)
  useEffect(() => {
    let frame = 0
    const read = () => { frame = 0; const r = ref.current?.getBoundingClientRect(); if (r) set(Math.round(Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))) * steps) / steps) }
    const on = () => { frame ||= requestAnimationFrame(read) }
    read(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(frame) }
  }, [steps])
  return [ref, p] as const
}
