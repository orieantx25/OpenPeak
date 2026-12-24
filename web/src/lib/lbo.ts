export interface Deal { ebitda: number; entryMultiple: number; debtPct: number; interestRate: number; growth: number; marginGain: number; margin: number; capexPct: number; taxRate: number; feePct: number; exitMultiple: number; years: number; depreciationPct: number }
export interface LboYear { year: number; revenue: number; ebitda: number; interest: number; cashForDebt: number; debt: number }
export interface LboResult {
  price: number; fees: number; debt: number; equity: number; exitValue: number; exitDebt: number; exitEquity: number
  moic: number; irr: number | null; rows: LboYear[]; minCover: number | null
  bridge: { profit: number; multiple: number; debt: number; fees: number }
}
/** Buyout with one equity cheque in and one out, so IRR has a closed form. All free cash repays debt. */
export function lbo(d: Deal): LboResult {
  const price = d.ebitda * d.entryMultiple, fees = price * (d.feePct / 100), debt0 = price * (d.debtPct / 100), equity = price + fees - debt0
  const rev0 = d.ebitda / (d.margin / 100)
  let debt = debt0, revenue = rev0, surplus = 0, minCover: number | null = null
  const rows: LboYear[] = []
  for (let t = 1; t <= d.years; t++) {
    revenue *= 1 + d.growth / 100
    const ebitda = revenue * ((d.margin + (d.marginGain * t) / d.years) / 100)
    const interest = debt * (d.interestRate / 100)
    const tax = Math.max(0, ebitda - revenue * (d.depreciationPct / 100) - interest) * (d.taxRate / 100)
    const cashForDebt = ebitda - interest - tax - revenue * (d.capexPct / 100)
    debt -= cashForDebt
    if (debt < 0) { surplus -= debt; debt = 0 }
    if (interest > 0) minCover = Math.min(minCover ?? Infinity, ebitda / interest)
    rows.push({ year: t, revenue, ebitda, interest, cashForDebt, debt })
  }
  const last = rows.at(-1)!, exitValue = last.ebitda * d.exitMultiple, exitDebt = last.debt - surplus
  const exitEquity = Math.max(0, exitValue - exitDebt), moic = exitEquity / equity
  return {
    price, fees, debt: debt0, equity, exitValue, exitDebt, exitEquity, moic, irr: moic > 0 ? (Math.pow(moic, 1 / d.years) - 1) * 100 : null, rows, minCover,
    bridge: { profit: (last.ebitda - d.ebitda) * d.entryMultiple, multiple: (d.exitMultiple - d.entryMultiple) * last.ebitda, debt: debt0 - exitDebt, fees: -fees },
  }
}
