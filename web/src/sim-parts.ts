import { companies } from './data.ts'
import { deriveAll, health } from './lib/finance.ts'
import type { Deal } from './lib/lbo.ts'
import type { Assumptions, SimBase } from './lib/simulate.ts'
import type { Company } from './lib/types.ts'

/* What the two simulators share between the computer and phone layouts. */
export let uploaded: Company | null = null
export const setUploaded = (c: Company | null) => { uploaded = c }
/** The turnaround page opens on the company that needs one most. */
export const weakest = [...companies].sort((a, b) => (health(deriveAll(a)).score ?? 999) - (health(deriveAll(b)).score ?? 999))[0]
/** Three ready-made sets of assumptions. */
export const presetsFor = (b: SimBase, base: Assumptions): Record<string, Assumptions> => ({
    'No action': base,
    Recovery: { ...base, growth: Math.max(base.growth, 6), price: 3, materialSaving: 3, peopleSaving: 5, overheadSaving: 8, workingCapitalDays: 10, assetSale: Math.round(b.debt * 0.05), newEquity: Math.round(b.debt * 0.1), debtRepayment: Math.round(b.debt * 0.03) },
    Downside: { ...base, growth: Math.min(base.growth - 8, -3), price: -2, costInflation: 7, interestRate: Math.round((base.interestRate + 1.5) * 10) / 10 },
  })
export function outcome(n: string, y: { netProfit: number; cover: number | null; fcf: number }) {
  if (y.netProfit > 0 && y.fcf > 0) return `On these assumptions, ${n} is profitable and generating cash by year 5.`
  if (y.netProfit > 0) return `On these assumptions, ${n} is profitable by year 5 but still spends more cash than it makes.`
  if (y.cover !== null && y.cover > 1) return `On these assumptions, ${n} covers its interest by year 5.`
  return `On these assumptions, ${n} is still losing money in year 5.`
}

/** Buyout settings that suit the company to begin with. */
export function startDeal(c: Company): Deal {
  const d = deriveAll(c).at(-1)!, ok = d.ebitda !== null && d.ebitda > 0 && d.ebitdaMargin !== null, y = c.years.at(-1)!, clamp = (v: number, a: number, b: number) => Math.round(Math.min(b, Math.max(a, v)) * 10) / 10
  return { ebitda: ok ? d.ebitda! : 100, margin: ok ? d.ebitdaMargin! : 15, entryMultiple: 10, debtPct: 50, interestRate: 11, growth: clamp(d.growth ?? 8, 0, 12), marginGain: 2, capexPct: clamp(((y.values.capex?.v ?? 0) / (d.revenue ?? 1)) * 100, 1, 12), taxRate: 25, feePct: 2, exitMultiple: 10, years: 5, depreciationPct: clamp(((y.values.depreciation?.v ?? 0) / (d.revenue ?? 1)) * 100, 1, 15) }
}
