import type { Company, Metric } from './types.ts'
export const ROWS: [Metric, string][] = [
  ['revenue', 'Revenue from operations'], ['otherIncome', 'Other income'], ['materials', 'Materials and goods sold'], ['employeeCost', 'Employee cost'], ['otherExpenses', 'Other expenses'],
  ['depreciation', 'Depreciation'], ['financeCosts', 'Finance costs'], ['exceptional', 'Exceptional items (gain is positive)'], ['pbt', 'Profit before tax'], ['tax', 'Tax'], ['netProfit', 'Net profit'],
  ['totalAssets', 'Total assets'], ['currentAssets', 'Current assets'], ['inventories', 'Inventories'], ['receivables', 'Trade receivables'], ['cash', 'Cash and bank balances'], ['currentInvestments', 'Current investments'],
  ['equity', 'Total equity'], ['retainedEarnings', 'Retained earnings'], ['totalLiabilities', 'Total liabilities'], ['currentLiabilities', 'Current liabilities'], ['payables', 'Trade payables'],
  ['borrowingsLong', 'Long-term borrowings'], ['borrowingsShort', 'Short-term borrowings'], ['leaseLiabilities', 'Lease liabilities'], ['otherDebt', 'Other debt'],
  ['operatingCashFlow', 'Cash from operations'], ['capex', 'Capital spending'],
]
export const template = () => `Item (₹ crore),FY24,FY25,FY26\n${ROWS.map(([, l]) => `"${l}",,,`).join('\n')}\n`
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [[]]; let cell = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++ } else q = false } else cell += c }
    else if (c === '"') q = true
    else if (c === ',') { rows.at(-1)!.push(cell); cell = '' }
    else if (c === '\n') { rows.at(-1)!.push(cell.replace(/\r$/, '')); cell = ''; rows.push([]) }
    else cell += c
  }
  rows.at(-1)!.push(cell); return rows.filter((r) => r.some((x) => x.trim()))
}
/** Accepts 1,234.5 · (1,234.5) · −1234. A blank cell stays missing; anything unreadable is an error. */
export function num(x: unknown): number | null | undefined {
  if (x === null || x === undefined || String(x).trim() === '' || String(x).trim() === '-') return null
  if (typeof x === 'number') return x
  const s = String(x).trim().replace(/[,₹\s]/g, '').replace('−', '-'), neg = /^\(.*\)$/.test(s), n = Number(s.replace(/[()]/g, ''))
  return Number.isFinite(n) ? (neg ? -n : n) : undefined
}
export function toCompany(rows: unknown[][], fileName: string): { company?: Company; errors: string[] } {
  const errors: string[] = [], head = (rows[0] ?? []).slice(1).map((x) => String(x ?? '').trim()).filter(Boolean)
  if (!head.length) return { errors: ['The first row needs a year in each column, such as FY25 and FY26.'] }
  const years = head.map((fy) => ({ fy, end: '', values: {} as Record<string, { v: number | null; src: string }> }))
  let found = 0
  for (const row of rows.slice(1)) {
    const label = String(row[0] ?? '').trim().toLowerCase(), hit = ROWS.find(([, l]) => l.toLowerCase() === label)
    if (!hit) { if (label) errors.push(`Row “${String(row[0])}” is not in the template, so it was skipped.`); continue }
    found++
    years.forEach((y, i) => { const v = num(row[i + 1]); if (v === undefined) errors.push(`${hit[1]}, ${y.fy}: “${String(row[i + 1])}” is not a number.`); else y.values[hit[0]] = { v, src: 'upload' } })
  }
  if (!found || !years.some((y) => y.values.revenue?.v)) return { errors: ['No revenue figures were found. Fill in the template and try again.', ...errors] }
  return { errors, company: { id: 'yours', name: fileName.replace(/\.\w+$/, ''), short: fileName.replace(/\.\w+$/, ''), ticker: 'Private', sector: 'Your file', hq: '', website: '', about: 'Read from a file on this device.', ownership: '', unit: 'INR crore',
    sources: [{ id: 'upload', title: fileName, publisher: 'You', url: '', retrieved: '' }], years } }
}
