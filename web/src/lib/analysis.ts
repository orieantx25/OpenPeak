import { calc, get, health, type Derived, type N } from './finance.ts'
import { hundred, type Hundred } from './story.ts'
import type { Company, Metric, Year } from './types.ts'

/** One row of a walk: a running total that starts, moves up and down, and ends. */
export interface Step { label: string; from: number; to: number; total: boolean }
type Move = [string, number]
/** Moves smaller than `tiny` still count, but get no row of their own. The first row always stays. */
function walk(parts: (Move | { total: string })[], tiny = 0): Step[] {
  let at = 0
  return parts.flatMap((p, i): Step[] => {
    if (!Array.isArray(p)) return [{ label: p.total, from: 0, to: at, total: true }]
    const from = at; at += p[1]
    return i > 0 && Math.abs(p[1]) <= tiny ? [] : [{ label: p[0], from, to: at, total: false }]
  })
}
/** Null as soon as one needed figure is missing, so a walk never hides a gap. */
const all = (y: Year, ms: Metric[]): number[] | null => { const v = ms.map((m) => get(y, m)); return v.some((x) => x === null) ? null : v as number[] }

/** From sales to net profit in one year. */
export function profitWalk(y: Year): Step[] | null {
  const v = all(y, ['revenue', 'materials', 'employeeCost', 'otherExpenses', 'depreciation', 'financeCosts', 'otherIncome', 'pbt', 'tax', 'netProfit']); if (!v) return null
  const [r, m, e, o, d, f, oi, pbt, tax, net] = v, special = pbt - (r + oi - m - e - o - d - f)
  return walk([['Sales', r], ['Goods and materials', -m], ['People', -e], ['Other running costs', -o], { total: 'Operating profit' }, ['Wear of equipment', -d], ['Interest', -f], ['Other income', oi], ['One-off items and partners', special], ['Tax', -tax], ['Closed businesses', net - pbt + tax], { total: 'Net profit' }], Math.abs(r) * 0.0005)
}
/** What moved operating profit between two years. */
export function changeWalk(a: Year | undefined, b: Year): Step[] | null {
  const ms: Metric[] = ['revenue', 'materials', 'employeeCost', 'otherExpenses'], p = a && all(a, ms), q = all(b, ms); if (!p || !q || !a) return null
  const base = p[0] - p[1] - p[2] - p[3]
  return walk([[a.fy, base], [q[0] >= p[0] ? 'More sales' : 'Fewer sales', q[0] - p[0]], ['Goods and materials', p[1] - q[1]], ['People', p[2] - q[2]], ['Other running costs', p[3] - q[3]], { total: b.fy }]).map((s, i) => i === 0 ? { ...s, total: true } : s)
}
/** From operating profit to the cash left after investment. */
export function cashWalk(d: Derived, y: Year): Step[] | null {
  const capex = get(y, 'capex'); if (d.ebitda === null || d.ocf === null || capex === null) return null
  return walk([['Operating profit', d.ebitda], ['Tax, stock, bills and one-offs', d.ocf - d.ebitda], { total: 'Cash from operations' }, ['Investment', -capex], { total: 'Free cash flow' }]).map((s, i) => i === 0 ? { ...s, total: true } : s)
}

export interface Sheet { owns: Move[]; owes: Move[]; gap: number }
/** What the company owns, and who has a claim on it. `gap` is how far claims exceed assets. */
export function sheet(y: Year): Sheet | null {
  const v = all(y, ['totalAssets', 'currentAssets', 'cash', 'inventories', 'totalLiabilities', 'payables', 'borrowingsLong', 'borrowingsShort', 'equity']); if (!v) return null
  const [ta, ca, cash, inv, tl, pay, bl, bs, eq] = v, o = (m: Metric) => get(y, m) ?? 0, rec = o('receivables'), funds = cash + o('currentInvestments'), debt = bl + bs + o('leaseLiabilities') + o('otherDebt')
  const owns: Move[] = [['Long-term assets', ta - ca], ['Other short-term assets', ca - funds - rec - inv], ['Stock', inv], ['Owed by customers', rec], ['Cash and investments', funds]]
  const owes: Move[] = [['Loans and leases', debt], ['Owed to suppliers', pay], ['Other dues', tl - pay - debt], ['Owners’ money', Math.max(0, eq)]]
  return [...owns, ...owes].some(([, x]) => x < -ta * 0.002) ? null : { owns: owns.map(([l, x]) => [l, Math.max(0, x)]), owes: owes.map(([l, x]) => [l, Math.max(0, x)]), gap: Math.max(0, -eq) }
}

export interface Return { fy: string; margin: N; turns: N; gearing: N; roe: N }
/** Return on owners' money, split into the three things that make it. */
export const returns = (c: Company, ds: Derived[]): Return[] => ds.map((d, i) => {
  const ta = get(c.years[i], 'totalAssets'), eq = d.equity !== null && d.equity > 0 ? d.equity : null
  return { fy: d.fy, margin: d.netMargin, turns: calc([d.revenue, ta], (r, a) => r / a), gearing: calc([ta, eq], (a, e) => a / e), roe: eq === null ? null : d.roe }
})
/** The health score as it would have stood after each year. The first year has no growth figure, so it is skipped. */
export const scores = (ds: Derived[]): { fy: string; score: N }[] => ds.slice(1).map((d, i) => ({ fy: d.fy, score: health(ds.slice(0, i + 2)).score }))
export const mix = (c: Company): { fy: string; h: Hundred }[] => c.years.flatMap((y) => { const h = hundred(y); return h ? [{ fy: y.fy, h }] : [] })
/** 0 for the weakest and 1 for the strongest of the values that exist. Equal values get equal ranks. */
export function rank(v: N, vs: N[], lowIsGood = false): N {
  const xs = vs.filter((x): x is number => x !== null); if (v === null || xs.length < 2) return null
  const p = xs.filter((x) => x < v).length + (xs.filter((x) => x === v).length - 1) / 2, r = p / (xs.length - 1)
  return lowIsGood ? 1 - r : r
}
