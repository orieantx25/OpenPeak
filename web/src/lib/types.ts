export type Metric =
  | 'revenue' | 'otherIncome' | 'materials' | 'employeeCost' | 'otherExpenses'
  | 'depreciation' | 'financeCosts' | 'exceptional' | 'jvShare' | 'pbt' | 'tax' | 'discontinued' | 'netProfit'
  | 'totalAssets' | 'currentAssets' | 'inventories' | 'receivables' | 'cash' | 'currentInvestments'
  | 'equity' | 'retainedEarnings' | 'totalLiabilities' | 'currentLiabilities' | 'payables'
  | 'borrowingsLong' | 'borrowingsShort' | 'leaseLiabilities' | 'otherDebt'
  | 'operatingCashFlow' | 'capex'

/** One reported figure. `v: null` means "not found", never zero. */
export interface Fact { v: number | null; src: string; page?: number; note?: string }
export interface Year { fy: string; end: string; values: Partial<Record<Metric, Fact>> }
export interface Source { id: string; title: string; publisher: string; url: string; retrieved: string }
export interface Company {
  id: string; name: string; short: string; ticker: string; sector: string; hq: string
  website: string; about: string; ownership: string
  /** Group accounts unless the company publishes only its own (it has no subsidiaries to combine). */
  basis?: 'standalone'
  /** A startup here is a company that grew up on venture money and now publishes audited accounts. */
  kind?: 'startup'
  /** A plain-word group of similar companies, used to filter charts and lists. */
  industry?: string
  /** Which RBI benchmark it is measured against. */
  peer?: 'manufacturing' | 'services'
  /** All figures are in crore rupees. */
  unit: 'INR crore'
  sources: Source[]; years: Year[]
}
export interface Deal {
  id: string; date: string; target: string; companyId?: string; buyer: string; type: string
  valueCr: number | null; summary: string; sourceTitle: string; sourceUrl: string
}
