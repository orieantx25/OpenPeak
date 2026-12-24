import { describe, expect, it } from 'vitest'
import { checks, derive, deriveAll, diagnose, health, verdict } from './finance.ts'
import { lbo, type Deal } from './lbo.ts'
import { defaults, simulate, baseOf } from './simulate.ts'
import { cashWalk, changeWalk, profitWalk, rank, returns, scores, sheet } from './analysis.ts'
import { backtest, outlook, quantile, room, surprises } from './outlook.ts'
import { hundred, marginStory } from './story.ts'
import type { Company, Metric, Year } from './types.ts'

// Synthetic figures for tests only. They never reach the site.
const yr = (fy: string, o: Partial<Record<Metric, number | null>>): Year => ({ fy, end: '', values: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { v, src: 't' }])) })
const good = { revenue: 1000, otherIncome: 10, materials: 500, employeeCost: 100, otherExpenses: 200, depreciation: 50, financeCosts: 20, pbt: 140, tax: 35, netProfit: 105, totalAssets: 1200, currentAssets: 500, inventories: 100, receivables: 100, cash: 60, equity: 700, retainedEarnings: 400, totalLiabilities: 500, currentLiabilities: 250, payables: 70, borrowingsLong: 150, borrowingsShort: 50, operatingCashFlow: 160, capex: 60 }
const co = (years: Year[]) => ({ years } as Company)
const base = co([yr('FY25', { ...good, revenue: 800 }), yr('FY26', good)])

describe('ratios, checked by hand', () => {
  const d = derive(base.years, 1)
  it('computes profit, cover and debt', () => {
    expect(d.ebitda).toBe(200); expect(d.ebitdaMargin).toBe(20); expect(d.ebit).toBe(150); expect(d.interestCover).toBe(7.5)
    expect(d.netDebt).toBe(140); expect(d.netDebtToEbitda).toBeCloseTo(0.7); expect(d.growth).toBeCloseTo(25); expect(d.fcf).toBe(100)
    expect(d.receivableDays).toBeCloseTo(36.5); expect(d.inventoryDays).toBeCloseTo(73); expect(d.payableDays).toBeCloseTo(36.5)
  })
  it('computes Altman Z', () => expect(d.altmanZ).toBeCloseTo(3.25 + 6.56 * (250 / 1200) + 3.26 * (400 / 1200) + 6.72 * (150 / 1200) + 1.05 * 1.4))
  it('never treats a missing value as zero', () => {
    const m = derive([yr('FY26', { ...good, materials: null })], 0)
    expect(m.ebitda).toBeNull(); expect(m.interestCover).toBeNull(); expect(m.revenue).toBe(1000)
  })
})
describe('diagnosis and score', () => {
  it('is quiet for a healthy company', () => { expect(diagnose(deriveAll(base))).toEqual([]); expect(health(deriveAll(base)).score).toBeGreaterThan(70) })
  it('flags a stressed company', () => {
    const bad = co([yr('FY25', good), yr('FY26', { ...good, revenue: 850, equity: -100, totalLiabilities: 1300, financeCosts: 200 })])
    const ds = deriveAll(bad)
    expect(ds[1].stressed).toBe(true); expect(health(ds).score).toBeLessThanOrEqual(24); expect(health(ds).band).toBe('Critical')
    expect(diagnose(ds).map((f) => f.id)).toEqual(expect.arrayContaining(['equity', 'cover', 'margin', 'decline']))
  })
  it('gives no score when two pillars are missing', () => expect(health(deriveAll(co([yr('FY26', { ...good, operatingCashFlow: null })]))).score).toBeNull())
})
describe('one-off items', () => {
  const make = (exceptional: number, pbt: number, netProfit: number) => deriveAll(co([yr('FY25', good), yr('FY26', { ...good, exceptional, pbt, netProfit })]))
  it('does not credit trading with a one-off gain', () => {
    const ds = make(500, 300, 290)
    expect(ds[1].underlying).toBe(-200); expect(verdict(ds)).toMatch(/^Profitable only because of a one-off gain/); expect(diagnose(ds).map((f) => f.id)).toContain('oneoff')
  })
  it('does not blame trading for a one-off charge', () => expect(verdict(make(-300, -160, -180))).toMatch(/^Profitable before a one-off charge/))
  it('leaves ordinary years alone', () => expect(verdict(make(0, 140, 105))).toMatch(/^Profitable\. /))
  it('skips stock measures for a service company', () => { const d = derive([yr('FY26', { ...good, materials: 1 })], 0); expect(d.inventoryDays).toBeNull(); expect(d.grossMargin).toBeNull(); expect(d.cashCycle).toBeNull() })
})
describe('data checks', () => {
  it('passes consistent accounts and catches a wrong figure', () => {
    expect(checks(co([yr('FY26', good)])).every((c) => c.ok)).toBe(true)
    expect(checks(co([yr('FY26', { ...good, equity: 750 })]))[0].ok).toBe(false)
    expect(checks(co([yr('FY26', { ...good, equity: null })]))[0].ok).toBeNull()
  })
})
describe('simulator', () => {
  const b = baseOf(base)!
  const flat = { ...defaults(b, 0), growth: 0, costInflation: 0 }
  it('repeats the base year when nothing changes', () => { const y = simulate(b, flat)[0]; expect(y.revenue).toBe(1000); expect(y.ebitda).toBeCloseTo(200); expect(y.netProfit).toBeCloseTo((150 - 20) * 0.75) })
  it('phases savings over two years', () => { const s = simulate(b, { ...flat, overheadSaving: 10 }); expect(s[0].ebitda).toBeCloseTo(210); expect(s[1].ebitda).toBeCloseTo(220) })
  it('keeps cash and debt consistent', () => {
    let prev = b.cash - b.debt
    for (const y of simulate(b, { ...flat, debtRepayment: 40 })) { expect(y.cash - y.debt).toBeCloseTo(prev + y.fcf); prev = y.cash - y.debt }
  })
  it('funds a shortfall with debt', () => { const s = simulate(b, { ...flat, price: -40 }); expect(s[4].debt).toBeGreaterThan(b.debt); expect(s[4].cash).toBe(0) })
})
describe('buyout', () => {
  const d: Deal = { ebitda: 100, entryMultiple: 8, debtPct: 50, interestRate: 10, growth: 0, marginGain: 0, margin: 20, capexPct: 2, taxRate: 0, feePct: 0, exitMultiple: 8, years: 5, depreciationPct: 0 }
  it('matches a hand-worked case', () => {
    // Debt 400; year 1 pays 100 − 40 interest − 10 capex = 50, leaving 350.
    const r = lbo(d); expect(r.equity).toBe(400); expect(r.rows[0].debt).toBeCloseTo(350)
    let debt = 400; for (let i = 0; i < 5; i++) debt = debt * 1.1 - 90
    expect(r.exitDebt).toBeCloseTo(debt); expect(r.moic).toBeCloseTo((800 - debt) / 400); expect(r.irr).toBeCloseTo((Math.pow((800 - debt) / 400, 0.2) - 1) * 100)
  })
  it('has a value bridge that adds up', () => { const r = lbo({ ...d, growth: 8, marginGain: 3, exitMultiple: 9, feePct: 2 }); const b = r.bridge; expect(b.profit + b.multiple + b.debt + b.fees).toBeCloseTo(r.exitEquity - r.equity) })
})
describe('file upload', async () => {
  const { parseCsv, toCompany, num } = await import('./upload.ts')
  it('reads Indian number formats and keeps blanks missing', () => { expect(num('1,23,456.5')).toBe(123456.5); expect(num('(120)')).toBe(-120); expect(num('')).toBeNull(); expect(num('abc')).toBeUndefined() })
  it('builds a company and reports bad cells', () => {
    const r = toCompany(parseCsv('x,FY25,FY26\n"Revenue from operations","1,000",1200\nTax,oops,\nNonsense,1,2\n'), 'a.csv')
    expect(r.company!.years[1].values.revenue!.v).toBe(1200); expect(r.company!.years[1].values.tax!.v).toBeNull(); expect(r.errors).toHaveLength(2)
  })
  it('rejects a file with no revenue', () => expect(toCompany([['x', 'FY26'], ['Tax', 1]], 'a.csv').company).toBeUndefined())
})
describe('startups', () => {
  const burn = co([yr('FY25', { ...good, revenue: 700 }), yr('FY26', { ...good, otherExpenses: 600, operatingCashFlow: -140, capex: 60, cash: 300, currentInvestments: 100, pbt: -260, tax: 0, netProfit: -260 })]), ds = deriveAll(burn)
  it('counts the months of cash left', () => { expect(ds[1].runway).toBeCloseTo(24); expect(diagnose(ds).map((f) => f.id)).toContain('runway'); expect(verdict(ds)).toMatch(/24 months/) })
  it('has no runway when the business funds itself', () => expect(deriveAll(base)[1].runway).toBeNull())
  it('scores cash conversion zero, not missing, when there is no profit', () => expect(health(ds).pillars.find((p) => p.key === 'cash')!.points).toBe(0))
})
describe('what happens to ₹100', () => {
  it('always adds up to whole rupees', () => { const h = hundred(yr('FY26', { ...good, revenue: 997 }))!; expect(h.parts.reduce((a, b) => a + b, 0)).toBe(h.total); expect(h.kept).toBe(100 - h.total) })
  it('matches a hand-worked year', () => expect(hundred(yr('FY26', good))).toEqual({ parts: [50, 10, 20, 5, 2], total: 87, kept: 13 }))
  it('is missing when a cost is missing', () => expect(hundred(yr('FY26', { ...good, materials: null }))).toBeNull())
  it('titles a swing from loss to profit', () => expect(marginStory(deriveAll(co([yr('FY25', { ...good, otherExpenses: 500 }), yr('FY26', good)])))).toBe('It keeps ₹20 of every ₹100 in sales, after losing ₹10 in FY25'))
})
describe('outlook', () => {
  const steady = { ...co([yr('FY24', { ...good, revenue: 1000 }), yr('FY25', { ...good, revenue: 1000 }), yr('FY26', good)]), id: 'a' } as Company, zero = [{ id: 'z', fy: 'FY26', growth: 0, margin: 0 }]
  it('repeats a flat company when nothing surprises', () => { const o = outlook(steady, zero, 0)!; expect(o.futures).toHaveLength(1); expect(o.futures[0].revenue[1]).toBeCloseTo(1000); expect(o.futures[0].ebit).toBeCloseTo(150); expect(o.covers).toBe(1); expect(o.years).toEqual(['FY27', 'FY28']) })
  it('pairs every surprise with every other', () => expect(outlook(steady, [...zero, { id: 'z', fy: 'FY25', growth: 0, margin: -20 }], 0)!.covers).toBeCloseTo(0.25))
  it('measures a surprise from the rule', () => { const s = surprises(co([yr('FY24', good), yr('FY25', { ...good, revenue: 1100 }), yr('FY26', { ...good, revenue: 1100 })]), 0); expect(s[0].growth).toBeCloseTo(-0.75 * Math.log(1.1)) })
  it('never uses the tested company to test itself', () => expect(backtest([steady], 0)).toEqual([]))
  it('interpolates quantiles', () => expect(quantile([0, 10], 0.25)).toBe(2.5))
  it('measures the room before interest is missed', () => { const r = room(base)!; expect(r.points).toBeCloseTo(13); expect(r.fall).toBeCloseTo((1 - 20 / 150) * 100) })
})
describe('detailed analysis', () => {
  const y = yr('FY26', { ...good, otherIncome: 10, pbt: 140 })
  it('walks from sales to the reported net profit', () => { const w = profitWalk(y)!; expect(w[0]).toEqual({ label: 'Sales', from: 0, to: 1000, total: false }); expect(w.find((s) => s.label === 'Operating profit')!.to).toBe(200); expect(w.at(-1)!.to).toBe(105); expect(w.some((s) => s.label.startsWith('One-off'))).toBe(false) })
  it('shows a one-off item as its own step', () => { const s = profitWalk(yr('FY26', { ...good, exceptional: 300, pbt: 440, netProfit: 405 }))!.find((q) => q.label.startsWith('One-off'))!; expect(s.to - s.from).toBe(300) })
  it('explains the change in operating profit', () => { const w = changeWalk(yr('FY25', { ...good, revenue: 800 }), y)!; expect(w[0].to).toBe(0); expect(w.at(-1)!.to).toBe(200); expect(w[1].to - w[1].from).toBe(200) })
  it('walks from profit to free cash flow', () => { const w = cashWalk(derive([y], 0), y)!; expect(w.map((s) => s.to)).toEqual([200, 160, 160, 100, 100]) })
  it('balances what it owns against what it owes', () => { const s = sheet(y)!, sum = (m: [string, number][]) => m.reduce((a, [, v]) => a + v, 0); expect(sum(s.owns)).toBe(1200); expect(sum(s.owes)).toBe(1200); expect(s.gap).toBe(0) })
  it('shows the gap when liabilities exceed assets', () => { const s = sheet(yr('FY26', { ...good, equity: -100, totalLiabilities: 1300 }))!; expect(s.gap).toBe(100) })
  it('splits return on equity into parts that multiply back', () => { const r = returns(base, deriveAll(base))[1]; expect((r.margin! * r.turns! * r.gearing!)).toBeCloseTo(r.roe!) })
  it('never walks across a missing figure', () => { expect(profitWalk(yr('FY26', { ...good, tax: null }))).toBeNull(); expect(sheet(yr('FY26', { ...good, cash: null }))).toBeNull() })
  it('scores each year with only what was known then', () => expect(scores(deriveAll(base))).toHaveLength(1))
  it('ranks fairly when values tie', () => { expect(rank(5, [5, 5, 1])).toBe(0.75); expect(rank(1, [1, 2, 3], true)).toBe(1); expect(rank(null, [1, 2])).toBeNull() })
})
