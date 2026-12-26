import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { ECharts } from 'echarts/core'
import { Poster, type Art } from './art.tsx'
import type { N } from './lib/finance.ts'
import { canMove } from './motion.tsx'
import { usePhone } from './phone/use-phone.ts'
// The chart library is large, so it is fetched after the page has been drawn.
type Lib = typeof import('./echarts.ts')
let lib: Lib | undefined
const getLib = () => import('./echarts.ts').then((m) => (lib = m))

export const cr = (v: N | undefined, digits = 0) => v === null || v === undefined ? 'Not found' : `${v < 0 ? '−' : ''}₹${Math.abs(v).toLocaleString('en-IN', { maximumFractionDigits: digits })} cr`
export const fmt = (v: N | undefined, unit = '', d = 1) => v === null || v === undefined ? 'Not found' : `${v < 0 && Math.abs(v) >= 0.5 / 10 ** d ? '−' : ''}${Math.abs(v).toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d })}${unit}`

export interface Series { name: string; data: N[]; kind?: 'bar' | 'line' }
/** One axis per chart. Missing values leave a gap; a table view sits under every chart. */
export function Chart({ title, note, labels, series, unit, ref0 }: { title: string; note?: string; labels: string[]; series: Series[]; unit: 'cr' | '%' | 'x' | 'days'; ref0?: { value: number; label: string } }) {
  const box = useRef<HTMLDivElement>(null), id = useId()
  const show = (v: N) => unit === 'cr' ? cr(v) : fmt(v, unit === '%' ? '%' : unit === 'x' ? '×' : ' days', unit === 'days' ? 0 : 1)
  const inst = useRef<ECharts | null>(null), draw = useRef(() => {}), key = JSON.stringify([labels, series, unit, ref0])
  useEffect(() => {
    draw.current = () => {
      const c = inst.current, el = box.current; if (!c || !el) return
      const s = getComputedStyle(document.documentElement), v = (n: string) => s.getPropertyValue(n).trim()
      const cols = [v('--s1'), v('--s2'), v('--s3')], text = { color: v('--muted'), fontFamily: 'Archivo Variable', fontSize: 12 }
      c.setOption({
        animationDuration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1100, animationEasing: 'cubicOut', animationDurationUpdate: 0, color: cols,
        grid: { left: 4, right: 14, top: series.length > 1 ? 38 : 16, bottom: 4, containLabel: true },
        legend: series.length > 1 ? { top: 0, left: 0, icon: 'roundRect', itemWidth: 12, itemHeight: 8, textStyle: text } : undefined,
        tooltip: { trigger: 'axis', confine: true, backgroundColor: v('--card'), borderColor: v('--line'), textStyle: { color: v('--ink'), fontFamily: 'Archivo Variable', fontSize: 13 }, valueFormatter: (x: unknown) => show(typeof x === 'number' ? x : null) },
        xAxis: { type: 'category', data: labels, axisTick: { show: false }, axisLine: { lineStyle: { color: v('--line') } }, axisLabel: { ...text, interval: 0, width: Math.max(30, (el.clientWidth - 60) / labels.length - 6), overflow: 'break', lineHeight: 14 } },
        yAxis: { type: 'value', splitNumber: 4, max: ref0 ? (r: { max: number }) => r.max < ref0.value ? ref0.value * 1.2 : null : undefined, splitLine: { lineStyle: { color: v('--line') } }, axisLabel: { ...text, formatter: (x: number) => x.toLocaleString('en-IN').replace('-', '−') } },
        series: series.map((q, i) => ({ q, i })).filter(({ q }) => q.data.some((x) => x !== null)).map(({ q, i }) => ({
          name: q.name, type: q.kind ?? 'bar', data: q.data.map((x) => x === null ? '-' : q.kind === 'line' ? x : { value: x, itemStyle: { borderRadius: x < 0 ? [0, 0, 4, 4] : [4, 4, 0, 0] } }), barMaxWidth: 24, barGap: '10%', lineStyle: { width: 2 }, symbol: 'circle', symbolSize: 8,
          itemStyle: q.kind === 'line' ? { borderColor: v('--card'), borderWidth: 2, color: cols[i] } : { color: cols[i] }, connectNulls: false,
          markLine: i === 0 && ref0 ? { silent: true, symbol: 'none', lineStyle: { color: v('--muted'), type: [6, 4], width: 1.5 }, label: { formatter: ref0.label, position: 'insideEndTop', color: v('--muted'), fontSize: 11 }, data: [{ yAxis: ref0.value }] } : undefined,
        })),
      }, true)
    }
    draw.current()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key holds every input
  }, [key])
  useEffect(() => {
    const el = box.current!; let begun = false, gone = false
    const open = (m: Lib) => { if (gone) return; inst.current = m.init(el, null, { renderer: 'svg' }); draw.current() }
    const start = () => { if (begun) return; begun = true; io.disconnect(); if (lib) open(lib); else void getLib().then(open) }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) start() }, { rootMargin: '0px 0px -12% 0px' })
    if (canMove()) { io.observe(el); void getLib() } else start()
    addEventListener('beforeprint', start)
    const ro = new ResizeObserver(() => { const c = inst.current; if (!c || el.clientWidth === c.getWidth()) return; c.resize(); draw.current() }); ro.observe(el)
    const mo = new MutationObserver(() => draw.current()); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => { gone = true; removeEventListener('beforeprint', start); io.disconnect(); ro.disconnect(); mo.disconnect(); inst.current?.dispose(); inst.current = null }
  }, [])
  return (
    <figure className="card p-5 sm:p-7 min-w-0" aria-labelledby={id}>
      <figcaption id={id} className="poster text-2xl">{title}</figcaption>
      {note && <p className="text-muted mt-2">{note}</p>}
      <div ref={box} className="h-60 mt-3" aria-hidden="true" />
      <details className="mt-2 text-sm"><summary className="text-muted">See the numbers{unit === 'cr' ? ', in ₹ crore' : ''}</summary>
        <div className="overflow-x-auto mt-2"><table className="w-full text-left"><thead><tr><th className="py-1 pr-3 font-semibold">Period</th>{series.map((s) => <th key={s.name} className="py-1 pr-3 text-right font-semibold">{s.name}</th>)}</tr></thead>
          <tbody>{labels.map((l, i) => <tr key={l} className="border-t border-line"><td className="py-1 pr-3">{l}</td>{series.map((s) => <td key={s.name} className="num py-1 pr-3 text-right whitespace-nowrap">{show(s.data[i])}</td>)}</tr>)}</tbody></table></div>
      </details>
    </figure>
  )
}
export const Arrow = () => <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true"><path d="M0 7h15M9.5 1.5 15 7l-5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2.4" /></svg>
/** A figure in a ledger: no box, just a rule and a large number. */
export const Stat = ({ label, value, hint }: { label: string; value: string; hint?: string }) => (
  <div className="border-t-2 border-current pt-3 min-w-0"><p className="text-sm">{label}</p><p className="poster text-[1.7rem] sm:text-4xl mt-1 [overflow-wrap:anywhere]">{value}</p>{hint && <p className="text-sm opacity-75 mt-2">{hint}</p>}</div>)
export function Slider({ label, value, set, min, max, step = 1, unit, help }: { label: string; value: number; set: (n: number) => void; min: number; max: number; step?: number; unit: string; help?: string }) {
  const id = useId()
  return <div><div className="flex justify-between gap-3 text-sm"><label htmlFor={id}>{label}</label><output htmlFor={id} className="num whitespace-nowrap">{unit === '₹' ? cr(value) : `${value.toLocaleString('en-IN')}${unit}`}</output></div>
    <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} className="h-8" />{help && <p className="text-xs text-muted -mt-1">{help}</p>}</div>
}
/** Inside this, on a phone, sections fold away under their headings. */
export const Folding = createContext(false)
export function Section({ title, lead, children, id }: { title: string; lead?: ReactNode; children: ReactNode; id?: string }) {
  const phone = usePhone(), folds = useContext(Folding)
  if (phone && folds) return <details id={id} className="fold"><summary><h2 className="text-[1.45rem] grow">{title}</h2><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="m4 7.500 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg></summary><div className="pb-7">{lead && <p className="text-muted mb-5">{lead}</p>}{children}</div></details>
  return <section id={id} className="mt-20 sm:mt-28 scroll-mt-40"><div className="rise"><h2 className="h-sec max-w-[20ch]">{title}</h2>{lead && <p className="text-lg text-muted mt-4 max-w-[62ch]">{lead}</p>}</div><div className="mt-8">{children}</div></section>
}
const BANDS = { night: 'bg-night text-onnight', sun: 'bg-sun text-onsun', rani: 'bg-rani text-white', neel: 'bg-neel text-white', tint: 'bg-card' }
/** A full-width block of colour. */
export const Band = ({ colour, children, className = '' }: { colour: keyof typeof BANDS; children: ReactNode; className?: string }) => <section className={`${colour === 'tint' ? '' : 'on-colour'} ${BANDS[colour]} ${className}`}><div className="wrap py-16 sm:py-24">{children}</div></section>
/** Numbers up to 29 in words, for headings. */
export const word = (n: number): string => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'][n] ?? (n < 30 ? `Twenty-${word(n - 20).toLowerCase()}` : String(n))
/** The same opening on a phone: a poster with the drawing standing under the words. */
const PhoneHead = ({ title, lead, colour, art, children }: { title: ReactNode; lead?: ReactNode; art?: Art; colour: keyof typeof BANDS; children?: ReactNode }) => <div className={`on-colour relative overflow-hidden rounded-b-[32px] px-5 pt-[calc(84px+env(safe-area-inset-top))] ${art ? 'pb-44' : 'pb-9'} ${BANDS[colour]}`}>{art && <Poster kind={art} className="absolute bottom-0 right-0 h-44 w-[86%]" />}<div className="relative"><h1 className="text-[clamp(2.3rem,11vw,3.1rem)] leading-[.98]">{title}</h1>{lead && <p className="text-[1.08rem] leading-snug mt-4">{lead}</p>}{children}</div></div>
/** Every page except Home opens with one of these. */
export const PageHead = ({ title, lead, colour = 'sun', art, small, children }: { title: ReactNode; lead?: ReactNode; art?: Art; small?: boolean; colour?: keyof typeof BANDS; children?: ReactNode }) => usePhone() ? <PhoneHead {...{ title, lead, colour, art, children }} /> : <div className={`on-colour relative overflow-hidden -mt-20 pt-20 ${BANDS[colour]}`}>{art && <Poster kind={art} />}<div className={`wrap relative flex flex-col justify-center pt-12 pb-12 sm:pt-16 sm:pb-16 ${art ? 'lg:min-h-[27rem]' : ''}`}><h1 className={small ? 'text-[clamp(2.5rem,5vw,4.6rem)] max-w-[17ch] lg:max-w-[54%]' : 'h-page max-w-[13ch]'}>{title}</h1>{lead && <p className="text-lg sm:text-xl mt-6 max-w-[44ch]">{lead}</p>}{children}</div></div>
export const tone = (band: string) => band === 'Strong' ? 'text-good' : band === 'Mixed' ? 'text-warn' : band === 'Not enough data' ? 'text-muted' : 'text-bad'
/** Bar colour that agrees with the band's text colour. */
export const fill = (band: string) => band === 'Strong' ? 'var(--good)' : band === 'Mixed' ? 'var(--s2)' : 'var(--bad)'
/** On a phone the results sit far below the controls, so the two that matter most stay in view. */
export const Pinned = ({ items }: { items: [string, string][] }) => <div className="lg:hidden no-print sticky bottom-0 z-30 -mx-5 px-5 py-3 bg-night text-onnight flex justify-between gap-4" aria-hidden="true">{items.map(([l, v]) => <div key={l}><p className="text-xs opacity-75">{l}</p><p className="num font-semibold">{v}</p></div>)}</div>
export function useStored<T>(key: string, init: T) {
  const [v, set] = useState<T>(() => { try { return JSON.parse(localStorage.getItem(key) ?? '') as T } catch { return init } })
  return [v, (n: T) => { set(n); try { localStorage.setItem(key, JSON.stringify(n)) } catch { /* private browsing: keep in memory */ } }] as const
}
