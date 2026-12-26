import type { Company, Deal } from './lib/types.ts'
import { backtest, outlook, surprises } from './lib/outlook.ts'
import dealsJson from '../../data/deals.json'
import india from '../../data/india.json'
const files = import.meta.glob<{ default: Company }>('../../data/companies/*.json', { eager: true })
export const companies: Company[] = Object.values(files).map((f) => f.default).sort((a, b) => a.short.localeCompare(b.short))
export const byId = (id?: string) => companies.find((c) => c.id === id)
export const startups = companies.filter((c) => c.kind === 'startup')
/** How many reported figures the site holds. */
export const FIGURES = companies.reduce((a, c) => a + c.years.reduce((b, y) => b + Object.values(y.values).filter((f) => f?.v !== null).length, 0), 0)
export const deals = dealsJson as Deal[]
export const { benchmark: RBI, startups: STARTUP_INDIA } = india
/** "Honasa (Mamaearth)" is "Honasa" where space is short. */
export const brief = (c: Company) => c.short.split(' (')[0]

const avg = Math.log(1 + RBI.salesGrowth.all / 100)
/** The outlook for a company, drawn from the surprises of its own kind: startups or established companies. */
export const look = (c: Company) => outlook(c, companies.filter((x) => x.kind === c.kind).flatMap((x) => surprises(x, avg)), avg)
export const tested = () => backtest(companies, avg)
