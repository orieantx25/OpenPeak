import { derive, get, type N } from './finance.ts'
import type { Company } from './types.ts'

/**
 * Two-year outlook built only from Indian accounts.
 * 1. Sales growth moves a quarter of the way from last year's pace to the RBI average each year. The margin stays where it is.
 * 2. A "surprise" is how far a real company-year landed from that simple rule.
 * 3. Every pair of past surprises from the same kind of company is one possible future.
 * There is no random number: the same accounts always give the same answer.
 */
export const KEEP = 0.75
export interface Surprise { id: string; fy: string; growth: number; margin: number }
export interface Future { revenue: [number, number]; margin: [number, number]; ebit: number; covers: boolean }
export interface Outlook { futures: Future[]; covers: number; last: { revenue: number; margin: number }; years: [string, string] }
type Point = { fy: string; revenue: number; margin: number }

const points = (c: Company): Point[] | null => {
  const ps = c.years.map((y, i) => { const d = derive(c.years, i); return { fy: y.fy, revenue: d.revenue, margin: d.ebitdaMargin } })
  return ps.every((p) => p.revenue !== null && p.revenue > 0 && p.margin !== null) ? ps as Point[] : null
}
const rule = (last: number, avg: number) => KEEP * last + (1 - KEEP) * avg
const lg = (a: Point, b: Point) => Math.log(b.revenue / a.revenue)

export function surprises(c: Company, avg: number): Surprise[] {
  const p = points(c); if (!p) return []
  return p.slice(2).map((q, k) => ({ id: c.id, fy: q.fy, growth: lg(p[k + 1], q) - rule(lg(p[k], p[k + 1]), avg), margin: q.margin - p[k + 1].margin }))
}
const nextFy = (fy: string, k: number) => `FY${+fy.replace(/\D/g, '').slice(-2) + k}`

export function outlook(c: Company, pool: Surprise[], avg: number): Outlook | null {
  const p = points(c), y = c.years.at(-1)!, dep = get(y, 'depreciation'), interest = get(y, 'financeCosts')
  if (!p || p.length < 2 || !pool.length || dep === null || interest === null) return null
  const last = p.at(-1)!, g0 = lg(p.at(-2)!, last), depShare = dep / last.revenue
  const futures = pool.flatMap((a) => pool.map((b): Future => {
    const g1 = rule(g0, avg) + a.growth, r1 = last.revenue * Math.exp(g1), m1 = last.margin + a.margin
    const r2 = r1 * Math.exp(rule(g1, avg) + b.growth), m2 = m1 + b.margin, ebit = r2 * (m2 / 100 - depShare)
    return { revenue: [r1, r2], margin: [m1, m2], ebit, covers: ebit >= interest }
  }))
  return { futures, covers: futures.filter((f) => f.covers).length / futures.length, last, years: [nextFy(last.fy, 1), nextFy(last.fy, 2)] }
}
export const quantile = (xs: number[], q: number) => { const s = [...xs].sort((a, b) => a - b), i = (s.length - 1) * q, l = Math.floor(i); return s[l] + (s[Math.min(l + 1, s.length - 1)] - s[l]) * (i - l) }

export interface BackRow { c: Company; fy: string; growth: [number, number, number]; actual: number; margin: [number, number, number]; actualMargin: number; hitG: boolean; hitM: boolean; missRule: number; missFlat: number }
/** Predict each past year without using anything from the company being predicted. */
export function backtest(all: Company[], avg: number): BackRow[] {
  return all.flatMap((c) => {
    const p = points(c); if (!p) return []
    const pool = all.filter((x) => x.id !== c.id && x.kind === c.kind).flatMap((x) => surprises(x, avg)); if (!pool.length) return []
    const pct = (g: number) => (Math.exp(g) - 1) * 100
    return p.slice(2).map((q, k) => {
      const base = rule(lg(p[k], p[k + 1]), avg), gs = pool.map((s) => pct(base + s.growth)), ms = pool.map((s) => p[k + 1].margin + s.margin)
      const band = (xs: number[]): [number, number, number] => [quantile(xs, 0.1), quantile(xs, 0.5), quantile(xs, 0.9)]
      const growth = band(gs), margin = band(ms), actual = pct(lg(p[k + 1], q))
      return { c, fy: q.fy, growth, actual, margin, actualMargin: q.margin, hitG: actual >= growth[0] && actual <= growth[2], hitM: q.margin >= margin[0] && q.margin <= margin[2],
        missRule: Math.abs(pct(base) - actual), missFlat: Math.abs(pct(avg) - actual) }
    })
  })
}

/** How much room is left before operating profit stops paying the interest bill. */
export interface Room { kind: 'room' | 'short' | 'none'; points: number; fall: N }
export function room(c: Company): Room | null {
  const d = derive(c.years, c.years.length - 1), i = get(c.years.at(-1)!, 'financeCosts')
  if (d.ebit === null || i === null || !d.revenue) return null
  const points = ((d.ebit - i) / d.revenue) * 100
  return { kind: d.ebit <= 0 ? 'none' : points >= 0 ? 'room' : 'short', points, fall: d.ebit > 0 && points >= 0 ? (1 - i / d.ebit) * 100 : null }
}
