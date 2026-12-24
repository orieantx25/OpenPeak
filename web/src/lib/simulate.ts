import { derive, get, type N } from './finance.ts'
import type { Company } from './types.ts'

export interface Assumptions {
  growth: number          // volume growth, % a year
  price: number           // one-time price change, %
  materialSaving: number  // % of material cost, phased over two years
  peopleSaving: number    // % of employee cost, phased over two years
  overheadSaving: number  // % of other expenses, phased over two years
  costInflation: number   // % a year on people and overheads
  capexPct: number        // % of revenue
  workingCapitalDays: number // working capital released, in days of revenue, phased over two years
  interestRate: number    // % on opening debt
  debtRepayment: number   // ₹ crore a year
  assetSale: number       // ₹ crore in year 1, all used to repay debt
  newEquity: number       // ₹ crore in year 1, all used to repay debt
  taxRate: number         // % of positive profit
}
export interface SimYear { label: string; revenue: number; ebitda: number; ebit: number; interest: number; netProfit: number; fcf: number; debt: number; cash: number; cover: N; margin: number; breakEven: N }
export interface SimBase { label: string; revenue: number; materials: number; people: number; overheads: number; depreciation: number; debt: number; cash: number; interest: number; capex: number }

export function baseOf(c: Company): SimBase | null {
  const y = c.years.at(-1)!, d = derive(c.years, c.years.length - 1)
  const need = [d.revenue, get(y, 'materials'), get(y, 'employeeCost'), get(y, 'otherExpenses'), get(y, 'depreciation'), d.debt, get(y, 'cash'), get(y, 'financeCosts'), get(y, 'capex')]
  if (need.some((x) => x === null)) return null
  const [revenue, materials, people, overheads, depreciation, debt, cash, interest, capex] = need as number[]
  return { label: y.fy, revenue, materials, people, overheads, depreciation, debt, cash: cash + (get(y, 'currentInvestments') ?? 0), interest, capex }
}
export function defaults(b: SimBase, growth: N): Assumptions {
  return {
    growth: Math.max(-10, Math.min(15, Math.round(growth ?? 5))), price: 0, materialSaving: 0, peopleSaving: 0, overheadSaving: 0,
    costInflation: 5, capexPct: Math.round(Math.min(50, (b.capex / b.revenue) * 100) * 10) / 10, workingCapitalDays: 0,
    interestRate: b.debt > 0 ? Math.round(Math.min(18, (b.interest / b.debt) * 100) * 10) / 10 : 9,
    debtRepayment: 0, assetSale: 0, newEquity: 0, taxRate: 25,
  }
}
export function simulate(b: SimBase, a: Assumptions, years = 5): SimYear[] {
  const out: SimYear[] = []
  let volume = 1, { debt, cash } = b
  for (let t = 1; t <= years; t++) {
    volume *= 1 + a.growth / 100
    const phase = Math.min(1, t / 2), infl = Math.pow(1 + a.costInflation / 100, t)
    const revenue = b.revenue * volume * (1 + a.price / 100)
    // Materials follow volume, not price. People and overheads follow inflation and half of volume growth.
    const semi = 1 + (volume - 1) / 2
    const materials = b.materials * volume * (1 - (a.materialSaving / 100) * phase)
    const people = b.people * infl * semi * (1 - (a.peopleSaving / 100) * phase)
    const overheads = b.overheads * infl * semi * (1 - (a.overheadSaving / 100) * phase)
    const ebitda = revenue - materials - people - overheads
    const ebit = ebitda - b.depreciation
    const interest = debt * (a.interestRate / 100)
    const pbt = ebit - interest, tax = Math.max(0, pbt) * (a.taxRate / 100), netProfit = pbt - tax
    const wc = t <= 2 ? (a.workingCapitalDays / 365) * revenue * 0.5 : 0
    const fcf = ebitda - tax - revenue * (a.capexPct / 100) + wc - interest
    const oneOff = t === 1 ? a.assetSale + a.newEquity : 0
    const repay = Math.min(debt, a.debtRepayment + oneOff)
    cash += fcf + oneOff - repay
    debt -= repay
    // A cash shortfall is funded by new debt, so the cost of delay stays visible.
    if (cash < 0) { debt -= cash; cash = 0 }
    const contribution = (revenue - materials) / revenue
    out.push({ label: `Year ${t}`, revenue, ebitda, ebit, interest, netProfit, fcf, debt, cash, cover: interest > 0 ? ebit / interest : null, margin: (ebitda / revenue) * 100,
      breakEven: contribution > 0 ? (people + overheads + b.depreciation + interest) / contribution : null })
  }
  return out
}
