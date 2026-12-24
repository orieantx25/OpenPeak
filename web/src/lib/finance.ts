import type { Company, Metric, Year } from './types.ts'

export type N = number | null
export const get = (y: Year | undefined, m: Metric): N => y?.values[m]?.v ?? null
/** Null-safe arithmetic: one missing input makes the answer missing. */
export const calc = (xs: N[], f: (...n: number[]) => number): N => {
  if (xs.some((x) => x === null)) return null
  const r = f(...(xs as number[]))
  return Number.isFinite(r) ? r : null
}
/** Optional lines (for example "other debt") count as zero only when the company does not report them. */
const opt = (y: Year, m: Metric) => get(y, m) ?? 0

export interface Derived {
  fy: string; revenue: N; growth: N; grossMargin: N; ebitda: N; ebitdaMargin: N; ebit: N; netProfit: N; netMargin: N
  /** Profit before tax without one-off items: what the year's trading earned. */
  underlying: N; oneOff: number; taxCredit: N
  debt: N; netDebt: N; netDebtToEbitda: N; debtToEquity: N; interestCover: N; currentRatio: N; quickRatio: N
  receivableDays: N; inventoryDays: N; payableDays: N; cashCycle: N
  ocf: N; fcf: N; cashConversion: N; roce: N; roe: N; roa: N; equity: N; /** Cash and quick investments. */ funds: N; /** Months those funds last at this year's burn; null when the business funds itself. */ runway: N; altmanZ: N; stressed: boolean | null
}

export function derive(years: Year[], i: number): Derived {
  const y = years[i], p = years[i - 1]
  const g = (m: Metric) => get(y, m)
  const revenue = g('revenue')
  const ebitda = calc([revenue, g('materials'), g('employeeCost'), g('otherExpenses')], (r, m, e, o) => r - m - e - o)
  const ebit = calc([ebitda, g('depreciation')], (a, b) => a - b)
  const debt = calc([g('borrowingsLong'), g('borrowingsShort')], (a, b) => a + b + opt(y, 'leaseLiabilities') + opt(y, 'otherDebt'))
  const netDebt = calc([debt, g('cash')], (d, c) => d - c - opt(y, 'currentInvestments'))
  const equity = g('equity'), ta = g('totalAssets')
  // Gross margin and stock days mean nothing for a service company that buys almost no goods.
  const goods = calc([g('materials'), revenue], (m, r) => m / r), sellsGoods = goods !== null && goods >= 0.05
  const oneOff = opt(y, 'exceptional')
  const pct = (a: N, b: N) => calc([a, b], (x, z) => (x / z) * 100)
  const days = (a: N, b: N) => calc([a, b], (x, z) => (x / z) * 365)
  const receivableDays = days(g('receivables'), revenue)
  const inventoryDays = !sellsGoods ? null : days(g('inventories'), g('materials'))
  const payableDays = days(g('payables'), calc([g('materials'), g('otherExpenses')], (a, b) => a + b))
  const interestCover = g('financeCosts') === 0 ? null : calc([ebit, g('financeCosts')], (a, b) => a / b)
  const ocf = g('operatingCashFlow'), fcf = calc([ocf, g('capex')], (a, b) => a - b), funds = calc([g('cash')], (c) => c + opt(y, 'currentInvestments'))
  return {
    fy: y.fy, revenue, growth: p ? calc([revenue, get(p, 'revenue')], (a, b) => (a / b - 1) * 100) : null,
    grossMargin: !sellsGoods ? null : pct(calc([revenue, g('materials')], (a, b) => a - b), revenue),
    ebitda, ebitdaMargin: pct(ebitda, revenue), ebit, netProfit: g('netProfit'), netMargin: pct(g('netProfit'), revenue),
    underlying: calc([g('pbt')], (a) => a - oneOff), oneOff, taxCredit: calc([g('tax')], (t) => Math.max(0, -t)),
    debt, netDebt,
    netDebtToEbitda: ebitda !== null && ebitda <= 0 ? null : calc([netDebt, ebitda], (a, b) => a / b),
    debtToEquity: equity !== null && equity <= 0 ? null : calc([debt, equity], (a, b) => a / b),
    interestCover,
    currentRatio: calc([g('currentAssets'), g('currentLiabilities')], (a, b) => a / b),
    quickRatio: calc([g('currentAssets'), g('inventories'), g('currentLiabilities')], (a, b, c) => (a - b) / c),
    receivableDays, inventoryDays, payableDays,
    cashCycle: calc([receivableDays, inventoryDays, payableDays], (a, b, c) => a + b - c),
    ocf, fcf, funds, runway: fcf === null || fcf >= 0 ? null : calc([funds, fcf], (f, x) => (f / -x) * 12),
    cashConversion: ebitda !== null && ebitda <= 0 ? null : pct(ocf, ebitda),
    roce: pct(ebit, calc([ta, g('currentLiabilities')], (a, b) => a - b)),
    roe: equity !== null && equity <= 0 ? null : pct(g('netProfit'), equity),
    roa: pct(g('netProfit'), ta), equity,
    // Altman Z''-score for non-US and non-manufacturing companies.
    altmanZ: calc([g('currentAssets'), g('currentLiabilities'), g('retainedEarnings'), ebit, equity, g('totalLiabilities'), ta],
      (ca, cl, re, eb, eq, tl, a) => 3.25 + 6.56 * ((ca - cl) / a) + 3.26 * (re / a) + 6.72 * (eb / a) + 1.05 * (eq / tl)),
    stressed: interestCover === null || equity === null ? null : interestCover < 0.75 && equity < 0,
  }
}
export const deriveAll = (c: Company) => c.years.map((_, i) => derive(c.years, i))

/* ---------- Health score: published, linear, no hidden inputs ---------- */
export interface Pillar { key: string; label: string; value: N; unit: string; points: N; low: number; high: number; why: string }
const scale = (v: N, low: number, high: number): N => v === null ? null : Math.round(Math.min(1, Math.max(0, (v - low) / (high - low))) * 200) / 10
export function health(ds: Derived[]): { score: N; pillars: Pillar[]; band: string; cap: string | null } {
  const d = ds.at(-1)!, first = ds[0]
  const n = ds.length - 1
  const cagr = n > 0 && first.revenue && d.revenue && first.revenue > 0 ? (Math.pow(d.revenue / first.revenue, 1 / n) - 1) * 100 : null
  // Losses with debt score zero on leverage, rather than going missing.
  const lev = d.netDebt === null || d.ebitda === null ? null : d.netDebt <= 0 ? 0 : d.ebitda <= 0 ? 6 : Math.min(6, d.netDebt / d.ebitda)
  // No operating profit means nothing could be turned into cash: zero points, not a missing pillar.
  const conv = d.ebitda !== null && d.ebitda <= 0 ? 0 : d.cashConversion
  const P = (key: string, label: string, value: N, unit: string, low: number, high: number, why: string): Pillar =>
    ({ key, label, value, unit, low, high, why, points: scale(value, low, high) })
  const pillars = [
    P('growth', 'Growth', cagr, '% a year', -5, 15, `Average yearly revenue growth since ${first.fy}`),
    P('margin', 'Profitability', d.ebitdaMargin, '% margin', 0, 20, 'Operating profit before depreciation, as a share of revenue'),
    P('cover', 'Interest cover', d.interestCover, 'times', 0.75, 5, 'How many times operating profit pays the interest bill'),
    P('leverage', 'Debt load', lev, 'times EBITDA', 6, 0, 'Debt after cash, against a year of operating profit'),
    P('cash', 'Cash conversion', conv, '% of EBITDA', 0, 90, 'How much operating profit arrives as cash'),
  ]
  const known = pillars.filter((p) => p.points !== null)
  // At least four of five pillars are needed; missing pillars are left out, not scored as zero.
  const raw = known.length < 4 ? null : Math.round((known.reduce((s, p) => s + p.points!, 0) / (known.length * 20)) * 100)
  // Good margins cannot hide a broken balance sheet, so two published limits apply.
  const limit = d.stressed ? 24 : d.equity !== null && d.equity < 0 ? 44 : 100
  const score = raw === null ? null : Math.min(raw, limit)
  const cap = raw === null || raw <= limit ? null : `The five measures add up to ${raw}. The score is held at ${limit} because liabilities exceed assets${d.stressed ? ' and operating profit does not cover interest' : ''}.`
  const band = score === null ? 'Not enough data' : score >= 70 ? 'Strong' : score >= 45 ? 'Mixed' : score >= 25 ? 'Weak' : 'Critical'
  return { score, pillars, band, cap }
}

/* ---------- Diagnosis: each finding carries its evidence ---------- */
export type Lever = 'pricing' | 'materials' | 'people' | 'overheads' | 'workingCapital' | 'debt' | 'assets' | 'equity' | 'growth' | 'capex'
export interface Finding { id: string; severity: 1 | 2 | 3; title: string; evidence: string; meaning: string; levers: Lever[]; ask: string }
const f1 = (x: number) => x.toLocaleString('en-IN', { maximumFractionDigits: 1, minimumFractionDigits: 1 }).replace('-', '−')
const cr = (x: number) => `${x < 0 ? '−' : ''}₹${Math.abs(x).toLocaleString('en-IN', { maximumFractionDigits: 0 })} crore`
export const RULES = 14
/** True when a one-off item, not trading, decides whether the year shows a profit or a loss. */
const flipped = (d: Derived) => d.netProfit !== null && d.underlying !== null && d.oneOff !== 0 && (d.netProfit > 0) !== (d.underlying > 0) && (d.oneOff > 0) === (d.netProfit > 0)
export function diagnose(ds: Derived[]): Finding[] {
  const out: Finding[] = [], d = ds.at(-1)!, p = ds.at(-2)
  const add = (f: Finding) => out.push(f)
  if (d.equity !== null && d.equity < 0) add({ id: 'equity', severity: 3, title: 'Liabilities exceed assets', evidence: `Equity was ${cr(d.equity)} in ${d.fy}.`, meaning: 'Past losses have used up all the owners’ money. New equity or a debt conversion is usually needed.', levers: ['equity', 'debt'], ask: 'Lender terms and any planned share issue' })
  if (d.interestCover !== null && d.interestCover < 1.5) add({ id: 'cover', severity: d.interestCover < 0.75 ? 3 : 2, title: d.interestCover < 1 ? 'Operating profit does not cover interest' : 'Interest cover is thin', evidence: d.interestCover < 0 ? `After depreciation the company made an operating loss in ${d.fy}, so nothing was left for interest.` : `Operating profit was ${f1(d.interestCover)} times the interest bill in ${d.fy}.`, meaning: 'Debt payments depend on new borrowing, asset sales or fresh equity.', levers: ['debt', 'pricing', 'overheads'], ask: 'Repayment schedule and interest rates by loan' })
  if (d.ebitda !== null && d.ebitda < 0) add({ id: 'loss', severity: 3, title: 'The core business loses money', evidence: `EBITDA was ${cr(d.ebitda)} in ${d.fy}.`, meaning: 'Costs are higher than sales even before depreciation and interest. Fast-growing startups often choose this; it still has to end before the money does.', levers: ['pricing', 'materials', 'people', 'overheads'], ask: 'Profit by product, region and customer' })
  if (d.runway !== null && d.ebitda !== null && d.ebitda < 0 && d.runway < 36) add({ id: 'runway', severity: d.runway < 12 ? 3 : 2, title: `Cash lasts about ${Math.round(d.runway)} months at this pace`, evidence: `It used ${cr(-d.fcf!)} in ${d.fy} and held ${cr(d.funds!)} in cash and short-term investments.`, meaning: 'Without a smaller loss or new money, this is roughly how long it can keep going. Longer deposits and investments are not counted, so the true figure may be higher.', levers: ['pricing', 'overheads', 'equity'], ask: 'Monthly cash use and money held in longer deposits' })
  if (p && d.ebitdaMargin !== null && p.ebitdaMargin !== null && d.ebitdaMargin < p.ebitdaMargin - 1) add({ id: 'margin', severity: d.ebitdaMargin < p.ebitdaMargin - 4 ? 3 : 2, title: 'Margins are falling', evidence: `EBITDA margin moved from ${f1(p.ebitdaMargin)}% in ${p.fy} to ${f1(d.ebitdaMargin)}% in ${d.fy}.`, meaning: 'Costs are growing faster than sales, or prices are under pressure.', levers: ['pricing', 'materials', 'overheads'], ask: 'Price changes, input costs and product mix' })
  if (d.growth !== null && d.growth < 0) add({ id: 'decline', severity: d.growth < -10 ? 3 : 2, title: 'Revenue is shrinking', evidence: `Revenue changed by ${f1(d.growth)}% in ${d.fy}.`, meaning: 'Fixed costs are spread over fewer sales.', levers: ['growth', 'pricing', 'overheads'], ask: 'Volumes, customer losses and market share' })
  if (d.netDebtToEbitda !== null && d.netDebtToEbitda > 3) add({ id: 'leverage', severity: d.netDebtToEbitda > 6 ? 3 : 2, title: 'Debt is heavy for the profit it earns', evidence: `Net debt was ${f1(d.netDebtToEbitda)} times EBITDA in ${d.fy}.`, meaning: 'It would take several years of operating profit to repay lenders.', levers: ['debt', 'assets', 'equity'], ask: 'Covenants, security and maturity dates' })
  if (d.currentRatio !== null && d.currentRatio < 1) add({ id: 'liquidity', severity: d.currentRatio < 0.6 ? 3 : 2, title: 'Short-term bills exceed short-term assets', evidence: `Current assets were ${d.currentRatio.toFixed(2)} times current liabilities in ${d.fy}.`, meaning: 'The company relies on suppliers, lenders or new cash to pay bills on time.', levers: ['workingCapital', 'debt'], ask: 'A 13-week cash forecast' })
  if (d.cashConversion !== null && d.cashConversion < 50) add({ id: 'cash', severity: d.cashConversion < 0 ? 3 : 2, title: 'Profit is not turning into cash', evidence: `Operating cash flow was ${f1(d.cashConversion)}% of EBITDA in ${d.fy}.`, meaning: 'Cash is tied up in stock or unpaid customer bills.', levers: ['workingCapital'], ask: 'Ageing of receivables and stock' })
  if (p && d.receivableDays !== null && p.receivableDays !== null && d.receivableDays > p.receivableDays + 10) add({ id: 'receivables', severity: 1, title: 'Customers are paying more slowly', evidence: `Receivable days rose from ${Math.round(p.receivableDays)} to ${Math.round(d.receivableDays)}.`, meaning: 'More sales are sitting unpaid at year end.', levers: ['workingCapital'], ask: 'Overdue invoices by customer' })
  if (p && d.inventoryDays !== null && p.inventoryDays !== null && d.inventoryDays > p.inventoryDays + 15) add({ id: 'inventory', severity: 1, title: 'Stock is building up', evidence: `Inventory days rose from ${Math.round(p.inventoryDays)} to ${Math.round(d.inventoryDays)}.`, meaning: 'Goods are taking longer to sell, or supply was bought early.', levers: ['workingCapital', 'materials'], ask: 'Slow-moving stock and planned launches' })
  if (d.oneOff !== 0 && d.underlying !== null && d.netProfit !== null && (flipped(d) || Math.abs(d.oneOff) > Math.abs(d.netProfit) * 0.5)) add({ id: 'oneoff', severity: d.oneOff > 0 ? 2 : 1, title: d.oneOff > 0 ? 'A one-off gain flatters the profit' : 'A one-off charge hides the usual profit', evidence: `One-off items came to ${cr(d.oneOff)} in ${d.fy}. Without them, profit before tax was ${cr(d.underlying)}.`, meaning: 'One-off items are accounting events that should not repeat. Judge the business on the figure without them.', levers: [], ask: 'A breakdown of one-off items and their cash effect' })
  if (d.taxCredit !== null && d.taxCredit > 0 && d.netProfit !== null && d.netProfit > 0 && d.taxCredit > d.netProfit * 0.1) add({ id: 'taxcredit', severity: 1, title: 'A tax credit lifts the net profit', evidence: `Tax added ${cr(d.taxCredit)} to profit in ${d.fy} instead of reducing it.`, meaning: 'Past losses were counted as future tax savings. Net profit will look lower once normal tax returns.', levers: [], ask: 'Tax losses left to use and when they run out' })
  if (d.fcf !== null && d.fcf < 0 && d.ebitda !== null && d.ebitda > 0) add({ id: 'fcf', severity: 1, title: 'Investment is larger than operating cash', evidence: `Free cash flow was ${cr(d.fcf)} in ${d.fy}.`, meaning: 'This can be healthy growth spending or a funding gap. The return on the spending decides which.', levers: ['capex'], ask: 'Expected return and timing of each project' })
  return out.sort((a, b) => b.severity - a.severity)
}

/* ---------- One-sentence answer ---------- */
export function verdict(ds: Derived[]): string {
  const d = ds.at(-1)!, p = ds.at(-2)
  if (d.netProfit === null) return 'There is not enough reported data for a verdict.'
  const lead = flipped(d) ? (d.netProfit > 0 ? 'Profitable only because of a one-off gain.' : 'Profitable before a one-off charge pushed it into a loss.') : d.netProfit > 0 && d.ebit !== null && d.ebit < 0 ? 'Profitable only with income from outside its main business.' : d.netProfit > 0 ? 'Profitable.' : 'Loss-making.'
  const sales = d.growth === null ? null : d.growth >= 10 ? 'sales are growing fast' : d.growth >= 0 ? 'sales are growing slowly' : 'sales are shrinking'
  const debt = d.equity !== null && d.equity < 0 ? 'it owes more than it owns'
    : d.netDebt !== null && d.netDebt <= 0 ? 'it holds more cash than debt'
    : d.interestCover !== null && d.interestCover < 1 ? 'operating profit does not cover its interest'
    : d.netDebtToEbitda !== null ? (d.netDebtToEbitda > 3 ? 'its debt is heavy for the profit it earns' : 'its debt is manageable') : null
  const middle = [sales, debt].filter(Boolean).join(', and ')
  const trend = p && d.ebitdaMargin !== null && p.ebitdaMargin !== null ? (d.ebitdaMargin > p.ebitdaMargin + 1 ? (d.ebitdaMargin < 0 ? 'Losses shrank against sales' : 'Margins improved') : d.ebitdaMargin < p.ebitdaMargin - 1 ? 'Margins fell' : 'Margins held steady') + ` in ${d.fy}.` : ''
  const last = d.runway !== null && d.ebitda !== null && d.ebitda < 0 ? `Its cash lasts about ${Math.round(d.runway)} months at this pace.` : ''
  return [lead, middle && `${middle[0].toUpperCase()}${middle.slice(1)}.`, trend, last].filter(Boolean).join(' ')
}

/* ---------- Data checks, also run by the sync ---------- */
export interface Check { fy: string; name: string; ok: boolean | null; gap: N }
export function checks(c: Company): Check[] {
  return c.years.flatMap((y) => {
    const g = (m: Metric) => get(y, m), tol = (g('totalAssets') ?? 0) * 0.0005 + 1
    const bs = calc([g('totalAssets'), g('equity'), g('totalLiabilities')], (a, e, l) => a - e - l)
    const pbt = calc([g('revenue'), g('otherIncome'), g('materials'), g('employeeCost'), g('otherExpenses'), g('depreciation'), g('financeCosts'), g('pbt')],
      (r, oi, m, e, o, d, f, x) => r + oi - m - e - o - d - f + opt(y, 'exceptional') + opt(y, 'jvShare') - x)
    const pat = calc([g('pbt'), g('tax'), g('netProfit')], (b, t, n) => b - t + opt(y, 'discontinued') - n)
    const mk = (name: string, gap: N): Check => ({ fy: y.fy, name, gap, ok: gap === null ? null : Math.abs(gap) <= tol })
    return [mk('Assets = equity + liabilities', bs), mk('Income − costs = profit before tax', pbt), mk('Profit before tax − tax = net profit', pat)]
  })
}
