import { describe, expect, it } from 'vitest'
import type { Derived } from './finance.ts'
import { fit } from './fit.ts'
import { type Bit, type Page, readReport } from './pdf.ts'

const year = (o: Partial<Derived>) => ({ ebitda: 200, ebit: 150, fcf: 80, ebitdaMargin: 20, growth: 8, netDebt: 0, debt: 0, equity: 500, ...o }) as Derived
describe('buyout-fit score', () => {
  it('gives full points to a steady, cash-rich business without debt', () => { const f = fit([year({}), year({ fcf: 120 }), year({ fcf: 120 })]); expect(f.score).toBe(100); expect(f.band).toBe('Good fit'); expect(f.cap).toBeNull() })
  it('works out the debt that profit can carry', () => { const f = fit([year({}), year({ netDebt: 340 })]); expect(f.room!.could).toBeCloseTo(681.8, 1); expect(f.measures.find((m) => m.key === 'debt')!.value).toBeCloseTo(50.1, 1) })
  it('holds the score down when there is nothing to pay lenders from', () => { expect(fit([year({}), year({ ebitda: -5, ebit: -20, ebitdaMargin: -1 })]).score).toBeLessThanOrEqual(10); expect(fit([year({}), year({ equity: -1 })]).score).toBe(24); expect(fit([year({}), year({ ebit: -1 })]).score).toBeLessThanOrEqual(24) })
  it('gives no score when two measures are missing', () => { const f = fit([year({ growth: null })]); expect(f.score).toBeNull(); expect(f.band).toBe('Not enough data') })
})

// Synthetic pages. Labels sit on the left and figures are right-aligned, as in a real report.
type Row = [string, ...string[]]
const page = (n: number, head: string[], rows: Row[], cols = [450, 550], heads = ['March 31, 2026', 'March 31, 2025']): Page => {
  const bits: Bit[] = []; let y = 30; const right = (s: string, r: number) => bits.push({ s, x: r - s.length * 5, r, y })
  for (const s of head) { bits.push({ s, x: 40, r: 40 + s.length * 5, y }); y += 14 }
  heads.forEach((s, i) => right(s, cols[i])); y += 14
  for (const [label, ...cells] of rows) { if (label) bits.push({ s: label, x: 40, r: 40 + label.length * 5, y }); cells.forEach((s, i) => s && right(s, cols[i])); y += 14 }
  return { n, w: 600, h: 800, bits }
}
const PL: Row[] = [['Revenue from operations', '1,000.00', '900.00'], ['Other income', '10.00', '5.00'], ['Total income', '1,010.00', '905.00'], ['Expenses'], ['Cost of materials consumed', '400.00', '380.00'], ['Employee benefits expense', '150.00', '140.00'], ['Finance costs', '20.00', '25.00'], ['Depreciation and amortisation expense', '40.00', '35.00'], ['Freight', '60.00', '50.00'], ['Other expenses', '140.00', '130.00'], ['Total expenses', '810.00', '760.00'], ['Profit before exceptional items and tax', '200.00', '145.00'], ['Exceptional items', '(30.00)', '-'], ['Profit before tax', '170.00', '145.00'], ['Current tax', '45.00', '40.00'], ['Deferred tax', '(5.00)', '(3.00)'], ['Profit for the year', '130.00', '108.00']]
const BS: Row[] = [['Non-current assets'], ['Property, plant and equipment', '500.00', '450.00'], ['Current assets'], ['Inventories', '100.00', '90.00'], ['(ii) Trade receivables', '120.00', '110.00'], ['(iii) Cash and cash equivalents', '80.00', '50.00'], ['Total current assets', '300.00', '250.00'], ['Total assets', '800.00', '700.00'], ['Equity'], ['Total equity', '500.00', '400.00'], ['Non-current liabilities'], ['(i) Borrowings', '100.00', '120.00'], ['Current liabilities'], ['(i) Borrowings', '50.00', '40.00'], ['Total outstanding dues of micro enterprises', '10.00', '10.00'], ['Total outstanding dues of creditors other than', ''], ['micro enterprises', '90.00', '80.00'], ['Total current liabilities', '200.00', '180.00'], ['Total liabilities', '300.00', '300.00'], ['Total equity and liabilities', '800.00', '700.00']]
const CF: Row[] = [['Cash flow from operating activities'], ['Adjustments for:'], ['Depreciation and amortisation expense', '40.00', '35.00'], ...Array.from({ length: 6 }, (_, i): Row => [`Movement ${i}`, '1.00', '2.00']), ['Net cash generated from operating activities', '160.00', '140.00'], ['Purchase of property, plant and equipment', '(70.00)', '(60.00)'], ['Net cash used in investing activities', '(70.00)', '(60.00)'], ['Net cash used in financing activities', '(60.00)', '(70.00)']]
const T = (s: string, g = 'Consolidated') => [`${g} ${s}`, '(All amounts in ₹ million, unless otherwise stated)']
const report = (g = 'Consolidated', from = 1) => [page(from, T('Balance Sheet', g), BS), page(from + 1, T('Statement of Profit and Loss', g), PL), page(from + 2, T('Statement of Cash Flows', g), CF)]

describe('reading a report', () => {
  const d = readReport(report())!, at = (m: 'revenue') => d.values[m]?.map((f) => f?.v)
  it('finds the years, the unit and the group accounts', () => { expect(d.years).toEqual(['FY26', 'FY25']); expect(d.unit).toBe('million'); expect(d.group).toBe(true) })
  it('reads the profit and loss, with unnamed costs as other expenses', () => {
    expect(at('revenue')).toEqual([1000, 900]); expect(at('otherExpenses' as 'revenue')).toEqual([200, 180]); expect(at('exceptional' as 'revenue')).toEqual([-30, 0]); expect(at('tax' as 'revenue')).toEqual([40, 37]); expect(at('netProfit' as 'revenue')).toEqual([130, 108]) })
  it('tells long and short borrowings apart and joins wrapped labels', () => { expect(at('borrowingsLong' as 'revenue')).toEqual([100, 120]); expect(at('borrowingsShort' as 'revenue')).toEqual([50, 40]); expect(at('payables' as 'revenue')).toEqual([100, 90]) })
  it('reads cash flow, with spending as a positive figure', () => { expect(at('operatingCashFlow' as 'revenue')).toEqual([160, 140]); expect(at('capex' as 'revenue')).toEqual([70, 60]) })
  it('tests the figures against printed totals', () => { expect(d.checks.length).toBeGreaterThanOrEqual(6); expect(d.checks.every((c) => c.ok)).toBe(true) })
  it('notices when a figure does not fit the printed total', () => { const wrong = PL.map((r): Row => r[0] === 'Freight' ? ['Freight', '600.00', '50.00'] : r); expect(readReport([page(1, T('Statement of Profit and Loss'), wrong)])!.checks.filter((c) => !c.ok).map((c) => c.fy)).toEqual(['FY26']) })
  it('prefers the group accounts to the single company', () => expect(readReport([...report('Standalone', 1), ...report('Consolidated', 20)])!.values.revenue![0]!.page).toBe(21))
  it('takes full years, not quarters, from a prospectus', () => {
    const wide = PL.map(([l, a, b]): Row => a ? [l, '1.00', '1.00', a, b!] : [l]), cols = [300, 380, 460, 540], heads = ['June 30, 2026', 'June 30, 2025', 'March 31, 2026', 'March 31, 2025']
    const r = readReport([page(1, T('Statement of Profit and Loss'), wide, cols, heads)])!; expect(r.years).toEqual(['FY26', 'FY25']); expect(r.values.revenue!.map((f) => f!.v)).toEqual([1000, 900]) })
  it('says nothing when there are no accounts', () => expect(readReport([page(1, ['Letter from the chair'], [['We had a good year', '12.0', '10.0']])])).toBeNull())
})
