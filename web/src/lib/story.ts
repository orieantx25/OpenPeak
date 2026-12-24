import { get, type Derived, type N } from './finance.ts'
import type { Year } from './types.ts'
/** Chart titles that state the finding. Each is a fixed sentence chosen by the figures. */
const n0 = (x: number) => Math.round(Math.abs(x)).toLocaleString('en-IN'), n1 = (x: number) => Math.abs(x).toLocaleString('en-IN', { maximumFractionDigits: 1 })
const words = ['', 'one year', 'two years', 'three years', 'four years', 'five years']
export const salesStory = (ds: Derived[]) => {
  const a = ds[0].revenue, b = ds.at(-1)!.revenue, span = words[ds.length - 1] ?? `${ds.length - 1} years`
  if (a === null || b === null || a <= 0 || ds.length < 2) return 'Sales and operating profit'
  const r = b / a
  return r >= 1.8 ? `Sales grew ${n1(r)} times over in ${span}` : r >= 1.02 ? `Sales rose ${n0((r - 1) * 100)}% in ${span}` : r <= 0.98 ? `Sales fell ${n0((1 - r) * 100)}% in ${span}` : `Sales have barely moved in ${span}`
}
export const marginStory = (ds: Derived[]) => {
  const a = ds[0].ebitdaMargin, b = ds.at(-1)!.ebitdaMargin
  if (b === null) return 'What is kept from each sale'
  const now = b >= 0 ? `It keeps ₹${n1(b)} of every ₹100 in sales` : `It loses ₹${n1(b)} on every ₹100 in sales`
  if (a === null || ds.length < 2 || Math.abs(b - a) < 0.5) return now
  return (a < 0) === (b < 0) ? `${now}, ${Math.abs(b) > Math.abs(a) ? 'up' : 'down'} from ₹${n1(a)}` : a < 0 ? `${now}, after losing ₹${n1(a)} in ${ds[0].fy}` : `${now}, after keeping ₹${n1(a)} in ${ds[0].fy}`
}
export const cashStory = (d: Derived) => d.fcf === null ? 'Cash made and cash left' : d.fcf >= 0 ? `The business funded itself in ${d.fy}, with ₹${n0(d.fcf)} crore to spare` : `It spent ₹${n0(d.fcf)} crore more than it made in ${d.fy}`
export const coverStory = (d: Derived) => d.interestCover === null ? 'Can it pay its interest?' : d.interestCover < 0 ? 'There is no operating profit to pay interest from' : d.interestCover < 1 ? 'Operating profit does not cover the interest bill' : `Operating profit pays the interest ${n1(d.interestCover)} times over`
export const debtStory = (d: Derived) => d.equity === null || d.debt === null ? 'Debt and owners’ money' : d.equity < 0 ? 'Past losses have used up all the owners’ money' : d.debt < d.equity * 0.02 ? 'It owes almost nothing' : d.debt > d.equity ? `Lenders have ₹${n1(d.debt / d.equity)} in the business for every ₹1 from owners` : `Owners have ₹${n1(d.equity / d.debt)} in the business for every ₹1 of debt`
export const daysStory = (d: Derived) => d.receivableDays === null || d.payableDays === null ? 'Where cash is tied up' : `Customers take ${n0(d.receivableDays)} days to pay. Suppliers wait ${n0(d.payableDays)}`

export const PARTS = ['Goods and materials', 'People', 'Other running costs', 'Wear of equipment', 'Interest'] as const
export interface Hundred { parts: number[]; total: number; kept: number }
/** What happens to ₹100 from customers. Whole rupees that always add up. Null if any cost was not found. */
export function hundred(y: Year): Hundred | null {
  const r = get(y, 'revenue'), raw: N[] = (['materials', 'employeeCost', 'otherExpenses', 'depreciation', 'financeCosts'] as const).map((m) => get(y, m))
  if (!r || r <= 0 || raw.some((x) => x === null || x < 0)) return null
  const xs = (raw as number[]).map((x) => (x / r) * 100), total = Math.round(xs.reduce((a, b) => a + b, 0)), parts = xs.map(Math.floor)
  const order = xs.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0])
  for (let k = 0, left = total - parts.reduce((a, b) => a + b, 0); left > 0; k++, left--) parts[order[k][1]]++
  return { parts, total, kept: 100 - total }
}
