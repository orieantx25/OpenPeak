import { type Derived, type N } from './finance.ts'

/** How well a business could carry the debt that a buyout puts on it. Built only from its own accounts: no price, no owner, no view on the shares. */
export interface Measure { key: string; label: string; short: string; value: N; unit: string; points: N; low: number; high: number; why: string }
export interface Fit { score: N; band: string; measures: Measure[]; cap: string | null; weakest: Measure | null; /** Debt that profit could cover on the debt test, and net debt now, both ₹ crore. */ room: { could: number; has: number } | null }
/** The debt test: loans at 11% a year, with operating profit covering the interest twice. */
export const RATE = 11, COVER = 2
const scale = (v: N, low: number, high: number): N => v === null ? null : Math.round(Math.min(1, Math.max(0, (v - low) / (high - low))) * 200) / 10
const all = (xs: N[]) => xs.some((x) => x === null) ? null : xs as number[]

export function fit(ds: Derived[]): Fit {
  const d = ds.at(-1)!, three = ds.slice(-3), n = three.length
  const e = all(three.map((x) => x.ebitda)), f = all(three.map((x) => x.fcf)), m = all(ds.map((x) => x.ebitdaMargin)), g = all(ds.slice(1).map((x) => x.growth))
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0), loss = m !== null && m.some((x) => x <= 0)
  const M = (key: string, label: string, short: string, value: N, unit: string, low: number, high: number, why: string): Measure => ({ key, label, short, value, unit, low, high, why, points: scale(value, low, high) })
  const room = d.ebit === null || d.netDebt === null ? null : { could: Math.max(0, d.ebit / COVER / (RATE / 100)), has: d.netDebt }
  const measures = [
    M('cash', 'Cash left over', 'Cash', !e || !f ? null : sum(e) <= 0 ? 0 : (sum(f) / sum(e)) * 100, '% of operating profit', 0, 50, `Cash from operations less investment, over ${n === 1 ? 'the last year' : `the last ${n === 2 ? 'two' : 'three'} years`}. This is what repays a buyout loan`),
    M('margin', 'Profit cushion', 'Cushion', d.ebitdaMargin, '% margin', 5, 20, 'Operating profit from each ₹100 of sales. A thin margin leaves no space for a bad year'),
    // A year without operating profit is the opposite of steady, however small the swings.
    M('steady', 'Steady profit', 'Steady', !m || m.length < 2 ? null : loss ? 12 : Math.max(...m) - Math.min(...m), 'points of margin between best and worst year', 12, 2, 'Lenders want the same interest every year, so profit should not swing'),
    M('sales', 'Sales hold up', 'Sales', !g?.length ? null : Math.min(...g), '% growth in the weakest year', -10, 5, 'How sales behaved in the hardest year on record here'),
    M('debt', 'Room to borrow', 'Room', room === null ? null : room.could <= 0 ? 0 : Math.max(0, (room.could - Math.max(0, room.has)) / room.could) * 100, '% of its safe debt still unused', 0, 80, `Safe debt here means loans at ${RATE}% with operating profit after depreciation covering the interest ${COVER === 2 ? 'twice' : `${COVER} times`}`),
  ]
  const known = measures.filter((x) => x.points !== null), raw = known.length < 4 ? null : Math.round((sum(known.map((x) => x.points!)) / (known.length * 20)) * 100)
  const limit = d.ebitda !== null && d.ebitda <= 0 ? 10 : d.equity !== null && d.equity < 0 ? 24 : d.ebit !== null && d.ebit <= 0 ? 24 : 100, score = raw === null ? null : Math.min(raw, limit)
  return {
    score, measures, weakest: known.length ? known.reduce((a, b) => b.points! < a.points! ? b : a) : null,
    band: score === null ? 'Not enough data' : score >= 70 ? 'Good fit' : score >= 45 ? 'Possible' : score >= 25 ? 'Hard' : 'Not now',
    cap: raw === null || raw <= limit ? null : `The five measures add up to ${raw}. The score is held at ${limit} because ${limit === 10 ? 'there is no operating profit to pay lenders from' : d.equity !== null && d.equity < 0 ? 'it already owes more than it owns' : 'nothing is left for interest once worn-out equipment is counted'}.`,
    room,
  }
}
