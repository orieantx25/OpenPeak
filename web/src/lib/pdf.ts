import type { Metric } from './types.ts'

/** A piece of text on a page. `x` and `r` are its left and right edges, and `y` grows downwards. */
export interface Bit { s: string; x: number; r: number; y: number }
export interface Page { n: number; w: number; h: number; bits: Bit[] }
export interface Found { v: number; page: number; line: string; worked?: boolean }
export interface Draft { years: string[]; unit: Unit | null; group: boolean; /** Sums the report itself prints, so a slip in reading shows up. */ checks: { fy: string; what: string; ok: boolean }[]; values: Partial<Record<Metric, (Found | null)[]>> }
export type Unit = 'crore' | 'million' | 'lakh' | 'thousand'
/** Divide a figure in this unit by the number to get crore. */
export const PER_CRORE: Record<Unit, number> = { crore: 1, million: 10, lakh: 100, thousand: 10000 }

interface Row { label: string; joined: string; cells: (number | null)[]; page: number; section: string }
interface Sheet { page: number; text: string; /** The top and foot of the whole page, where its title is. */ head: string; rows: Row[]; years: string[]; wide: boolean }
const NUM = /^[(\-–−]?\s*(?:₹|rs\.?|`)?\s*\d[\d,]*(?:\.\d+)?\s*\)?$/i, DASH = /^[-–—−]$/
const toNum = (s: string) => { const n = Number(s.replace(/[^\d.]/g, '')); return /^\s*[(\-–−]/.test(s) ? -n : n }

/** Rejoins numbers that a PDF stores in pieces, such as "(", "1,234.50" and ")". */
function lines(bits: Bit[]): Bit[][] {
  const rows: Bit[][] = []
  for (const b of [...bits].filter((q) => q.s.trim()).sort((a, z) => a.y - z.y)) { const last = rows.at(-1); if (last && Math.abs(last[0].y - b.y) < 3) last.push(b); else rows.push([b]) }
  return rows.map((row) => row.sort((a, z) => a.x - z.x).reduce<Bit[]>((out, b) => {
    const p = out.at(-1), s = b.s.trim(), near = p && b.x - p.r < 2.5
    if (p && near && (/^[\d,.()\s]+$/.test(p.s) && /^[\d,.)\s]+$/.test(s) || /^[(\-–−]$/.test(p.s.trim()) && /^\d/.test(s))) { p.s = p.s.trim() + s; p.r = b.r } else out.push({ ...b, s })
    return out
  }, []))
}
/** Lower case, without list marks such as (a), ii) or 1. */
const tidy = (s: string) => s.replace(/^\W*[IVX]+\s+(?=[A-Z])/, '').toLowerCase().replace(/^\W*(?:\(?[a-z]{1,4}\)|[ivx]+[.)]|\d+[.)]|[a-z][.)])?\W*/, '').replace(/^(total|sub-?total) ?[-–:] ?/, '$1 ')
const short = (y: string) => `FY${y.slice(-2)}`
/** The two years a statement compares, read from its column headings from left to right. */
function yearMarks(rows: Bit[][]): { y: string; x: number; march: boolean }[] {
  const seen: { y: string; x: number; march: boolean }[] = []
  for (const row of rows.slice(0, 22)) for (const b of row) for (const m of b.s.matchAll(/(?:march|mar)[\s,.'’-]*(?:31(?:st)?[\s,.-]*)?(20\d\d|\d\d)(?!\d)|\b20\d\d\s?[-–]\s?(\d\d)(?![\d-])|\b(20[12]\d)\b(?!\s*[-–])/gi)) {
    const y = short(m[1] ?? m[2] ?? m[3]), x = b.x + (((m.index ?? 0) + m[0].length) / Math.max(1, b.s.length)) * (b.r - b.x); seen.push({ y, x, march: !!m[1] })
  }
  return seen
}
const above = (seen: ReturnType<typeof yearMarks>, c: { r: number }) => seen.map((q) => ({ y: q.y, d: Math.abs(q.x - c.r) })).filter((q) => q.d < 45).sort((a, b) => a.d - b.d)[0]?.y
function yearsOf(seen: ReturnType<typeof yearMarks>, cols: { r: number }[]): string[] {
  // The year printed over a column is the one whose right edge is nearest to it, not a year in the page's running title.
  const over = cols.map((c) => above(seen, c))
  if (over[0] && over[1] && Math.abs(+over[0].slice(2) - +over[1].slice(2)) === 1) return over as string[]
  const best = new Map<string, number>(); for (const q of seen) best.set(q.y, Math.max(best.get(q.y) ?? -1, q.x))
  const top = [...best].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 2).filter(([y], _, all) => +all[0][0].slice(2) - +y.slice(2) <= 1)
  return top.length < 2 ? [] : top.sort((a, b) => a[1] - b[1]).map(([y]) => y)
}
/** Turns one page, or one half of a double page, into labelled rows with two columns of figures. */
function sheetOf(page: number, bits: Bit[]): Sheet {
  const raw = lines(bits), edges: { r: number; n: number }[] = []
  for (const row of raw) for (const b of row) if (NUM.test(b.s) && /[,.]\d/.test(b.s)) { const r = b.r - (b.s.endsWith(')') ? 2 : 0), e = edges.find((q) => Math.abs(q.r - r) < 9); if (e) { e.r = (e.r * e.n + r) / (e.n + 1); e.n++ } else edges.push({ r, n: 1 }) }
  // A prospectus can show a quarter and three years side by side. Only columns headed 31 March are full years, and the newest two are read.
  const marks = yearMarks(raw), busy = edges.sort((a, b) => b.n - a.n).filter((e) => e.n > (edges[0]?.n ?? 0) * 0.6)
  const march = busy.length > 2 ? busy.map((c) => ({ c, y: above(marks.filter((q) => q.march), { r: c.r }) })).filter((q) => q.y).sort((a, b) => b.y!.localeCompare(a.y!)) : []
  const pair = march.length > 1 && march[0].y !== march[1].y && march[1].y !== march[2]?.y ? [march[0].c, march[1].c] : null, wide = busy.length > 2 && !pair
  const cols = (pair ?? edges.slice(0, 2)).sort((a, b) => a.r - b.r); let held: string[] = [], section = ''
  const rows = raw.flatMap((row): Row[] => {
    const words: string[] = [], cells: (number | null)[] = [null, null]; let any = false
    for (const b of row) {
      const k = cols.findIndex((c) => Math.abs(c.r - b.r) < 13), n = NUM.test(b.s), dash = DASH.test(b.s)
      if (k >= 0 && (n || dash)) { cells[k] = dash ? 0 : toNum(b.s); any = true } else if (!n && !dash) words.push(b.s)
    }
    const label = words.join(' ').replace(/\s+/g, ' ').trim()
    const plain = tidy(label)
    if (!any) { if (/^non[\s-]*current assets/.test(plain)) section = 'nca'; else if (/^current assets/.test(plain)) section = 'ca'; else if (/^non[\s-]*current liabilities/.test(plain)) section = 'ncl'; else if (/^current liabilities/.test(plain)) section = 'cl'; else if (/^equity$|^shareholders/.test(plain)) section = 'eq'; held = [...held, label].slice(-2); return [] }
    const joined = [...held, label].join(' ').trim(); held = []
    return [{ label, joined, cells, page, section }]
  })
  return { page, wide, head: '', text: raw.map((r) => r.map((b) => b.s).join(' ')).join('\n').toLowerCase(), rows, years: yearsOf(pair ? marks.filter((q) => q.march) : marks, cols) }
}
export const halves = (p: Page): Sheet[] => {
  const parts = p.w > p.h * 1.15
  ? [sheetOf(p.n, p.bits.filter((b) => (b.x + b.r) / 2 < p.w / 2)), sheetOf(p.n, p.bits.filter((b) => (b.x + b.r) / 2 >= p.w / 2))] : [sheetOf(p.n, p.bits)]
  const head = parts.map((s) => s.text.slice(0, 700) + ' ' + s.text.slice(-250)).join(' '); return parts.map((s) => ({ ...s, head }))
}

export const KIND = {
  profit: (t: string) => /revenue from (?:operations|contracts?)|sale of (?:products|services)/.test(t) && /total (?:income|revenue)/.test(t) && /before[^\n]{0,60}tax/.test(t) && /finance costs?|interest/.test(t) && /depreciation/.test(t),
  // Some reports write only "Total" at the foot of each side.
  balance: (t: string) => (/total\s*[-–—]?\s*assets/.test(t) || /\ntotal [\d,]/.test(t) && /equity (?:and|&) liabilities/.test(t)) && /non[\s-]*current assets/.test(t) && /inventories|receivables/.test(t),
  cash: (t: string) => /operating activities/.test(t) && /adjustments? (?:for|to)/.test(t) && /depreciation/.test(t),
}
/** Lowest page score wins: group accounts before single-company ones, and the statement itself before notes that repeat it. */
function choose(all: Sheet[], ok: (t: string) => boolean, from = -1): number {
  const hits = all.map((s, i) => ({ s, i })).filter(({ s, i }) => (ok(s.text) || ok === KIND.profit && /revenue from/.test(s.text) && /total (?:income|revenue)/.test(s.text) && ok(s.text + (all[i + 1]?.text ?? ''))) && s.years.length === 2 && !s.wide && s.rows.length > 8)
  const rank = ({ s }: { s: Sheet }) => { // A page's own title settles it. A running menu can name both kinds of accounts on every page.
    const title = /(consolidated|standalone) (?:ind as )?(?:statement|balance|profit|cash)/.exec(s.head)?.[1], kind = title ? (title === 'consolidated' ? 0 : 6) : (/consolidated/.test(s.head) ? 0 : 4) + (/standalone/.test(s.head) ? 2 : 0)
    return kind + (/quarter|segment|summar|highlights|unaudited/.test(s.head) ? 3 : 0) + (/balance sheet|statement of (?:consolidated )?(?:profit|cash|assets)|cash flow statement|profit (?:and|&) loss/.test(s.head) ? 0 : 10) + ((s.text.match(/\d\s?%/g)?.length ?? 0) > 6 ? 5 : 0) }
  // The three statements sit together, so once one is found the others are looked for around it.
  const near = from < 0 ? [] : hits.filter((h) => Math.abs(h.i - from) <= 8).sort((a, b) => Math.abs(a.i - from) - Math.abs(b.i - from))
  return (near[0] ?? hits.sort((a, b) => rank(a) - rank(b) || a.i - b.i)[0])?.i ?? -1
}
/** Reads the three main statements out of an annual report. Anything it cannot find is left out, never guessed. */
export function readReport(pages: Page[]): Draft | null {
  const all = pages.flatMap(halves), pi = choose(all, KIND.profit); if (pi < 0) return null
  const group = /consolidated/.test(all[pi].head), bi = choose(all, KIND.balance, pi), ci = choose(all, KIND.cash, pi)
  const years = all[pi].years, out: Draft = { years, unit: null, group, checks: [], values: {} }, V = out.values
  // A long statement runs on to the next page. Its columns keep their order, so the rows are simply joined.
  const flow = (i: number, stop: RegExp) => { if (i < 0) return []; const rows = [...all[i].rows]; for (let k = i + 1; k <= i + 2 && k < all.length && !stop.test(all[k - 1].text); k++) { let sec = rows.at(-1)?.section ?? ''; for (const r of all[k].rows) { if (r.section) sec = r.section; rows.push({ ...r, section: sec }) } } return all[i].years[0] === years[0] ? rows : rows.map((r) => ({ ...r, cells: [...r.cells].reverse() })) }
  const P = flow(pi, /total comprehensive|earnings per|profit.*for the (?:year|period)/), B = flow(bi, /total (?:equity (?:and|&) )?liabilities(?!\s*\(net)[\s\S]*total equity (?:and|&) liabilities|total equity (?:and|&) liabilities/), C = flow(ci, /financing activities/)
  const at = (r: Row) => [r.label, r.joined].map(tidy)
  const line = (rs: Row[], k: number, sign = 1): Found | null => { const xs = rs.filter((r) => r.cells[k] !== null); return xs.length ? { v: sign * xs.reduce((a, r) => a + r.cells[k]!, 0), page: xs[0].page, line: xs.map((r) => r.label || r.joined).join(' + ') } : null }
  // A row's own words decide. The heading above it counts only when no row matches by itself.
  const hits = (rows: Row[], yes: RegExp, no?: RegExp, sec?: string) => { const go = (f: (r: Row) => string[]) => rows.filter((r) => (!sec || r.section === sec) && f(r).some((s) => yes.test(s) && !no?.test(s))), own = go((r) => [tidy(r.label)]); return own.length ? own : go(at) }
  const put = (m: Metric, rs: Row[], sign = 1) => { if (rs.length) out.values[m] = [line(rs, 0, sign), line(rs, 1, sign)] }
  const first = (rs: Row[]) => rs.slice(0, 1), last = (rs: Row[]) => rs.slice(-1)

  put('revenue', first(hits(P, /^(?:total )?revenue from (?:operations|contracts?)/)))
  // Every row between total income and total expenses is a cost. The named ones are picked out and the rest are other expenses,
  // because companies list their own items there, such as freight or network costs.
  const ti = P.findIndex((r) => at(r).some((q) => /^total (?:income|revenue)/.test(q))), te = P.findIndex((r, i) => i > ti && /^total (?:expenses?|expenditure)/.test(tidy(r.label))), fp = P.findIndex((r, i) => i > ti && at(r).some((q) => /(?:profit|loss).*before/.test(q)))
  const named: [Metric, RegExp][] = [['materials', /^(?:cost of (?:raw )?materials?|cost of (?:goods|services|trading)|(?:purchases?|cost) of (?:stock|traded|trading)|\(?(?:increase|decrease)[^a-z]*(?:\(?(?:increase|decrease)\)?)? ?in inventor|changes? in inventor|sub-?contract|project (?:purchases|bought))/], ['employeeCost', /^employees?\S* (?:benefits?|cost|remuneration)/], ['financeCosts', /^finance costs?|^interest (?:cost|expense)/], ['depreciation', /^depreciation|^amorti[sz]ation/]]
  const costs = ti < 0 ? [] : P.slice(ti + 1, te > 0 ? te : fp > 0 ? fp : ti + 1).filter((r) => /[a-z]/i.test(r.label)), used = new Set<Row>()
  for (const [m, re] of named) { const rs = (costs.some((r) => at(r).some((q) => re.test(q))) ? costs : P.slice(ti + 1, ti + 30)).filter((r) => at(r).some((q) => re.test(q))); put(m, rs); rs.forEach((r) => used.add(r)) }
  put('otherExpenses', costs.filter((r) => !used.has(r) && !/exceptional|before/.test(tidy(r.label))))
  if (ti >= 0 && V.revenue) put('otherIncome', P.slice(0, ti).filter((r) => r.label && !/revenue|^sales?\b|other operating|^income from operations/.test(tidy(r.label))))
  const adds = (k: number) => te > 0 && P[te].cells[k] !== null && Math.abs(P[te].cells[k]! - costs.reduce((a, r) => a + (r.cells[k] ?? 0), 0)) <= 1
  if (!V.materials && adds(0) && adds(1)) V.materials = [0, 1].map(() => ({ v: 0, page: P[te].page, line: 'No such row in the statement', worked: true }))
  // Where rows above total income do not add up to it, the printed total decides.
  years.forEach((_, k) => { const t = ti < 0 ? null : P[ti].cells[k], rev = V.revenue?.[k]?.v; if (t !== null && rev !== undefined && Math.abs(t - rev - (V.otherIncome?.[k]?.v ?? 0)) > 0.02) (V.otherIncome ??= [null, null])[k] = { v: +(t - rev).toFixed(2), page: P[ti].page, line: 'Total income less revenue from operations', worked: true } })
  const before = hits(P, /(?:profit|loss).*before (?:income )?tax/, /exceptional|share of|discontinued|comprehensive/); put('pbt', last(before.length ? before.slice(0, 2) : hits(P, /before (?:income )?tax/, /share of|discontinued|comprehensive/).slice(0, 2)))
  const tax = P.filter((r) => /^total (?:income )?tax|^(?:income )?tax expenses?/.test(tidy(r.label))); put('tax', tax.length ? first(tax) : hits(P, /^(?:current|deferred) (?:income )?tax|^(?:tax|income tax).*(?:earlier|prior|previous) (?:year|period)/, /comprehensive/))
  put('netProfit', first(hits(P, /(?:profit|loss)\)?.*(?:for the (?:year|period)|after tax)/, /before|comprehensive|attributable|discontinued|share of|total/)))

  // A total printed without a name belongs to the block above it.
  const bare = (sec: string) => last(B.filter((r) => r.section === sec && !/[a-z]/i.test(r.label) && r.cells.every((x) => x !== null)))
  put('totalAssets', first([...hits(B, /^total [-–—]?\s*assets/), ...B.filter((r) => r.section === 'ca' && /^total$/i.test(r.label.trim()))])); put('currentAssets', first([...hits(B, /^total current assets/), ...bare('ca')])); put('inventories', first(hits(B, /^inventor/, undefined, 'ca'))); put('receivables', first(hits(B, /^(?:\S+ )?trade receivables/, undefined, 'ca')))
  put('cash', hits(B, /cash and cash equivalents?|bank balances?|balances? with banks/, /^total/, 'ca').slice(0, 2)); put('currentInvestments', first(hits(B, /^(?:\S+ )?investments/, undefined, 'ca')))
  const own = hits(B, /^total equity/, /liabilities/); put('equity', own.length ? last(own) : bare('eq')); put('currentLiabilities', first([...hits(B, /^total current liab/), ...bare('cl')])); put('totalLiabilities', first(hits(B, /^total liabilities/, /equity/)))
  const loans = (sec: string) => B.filter((r) => r.section === sec && /borrowings/.test(tidy(r.label))), split = (sec: string) => !loans(sec).length && B.some((r) => r.section === sec && /borrowings/i.test(r.joined))
  put('borrowingsLong', first(loans('ncl'))); put('borrowingsShort', loans('cl').slice(0, 2)); put('leaseLiabilities', hits(B, /lease liabil/, /^total/))
  const dues = B.filter((r) => r.section === 'cl' && at(r).some((s) => /outstanding dues|dues (?:of|to) (?:micro|creditors|others)|acceptances|other than micro|trade payables/.test(s) && !/^total(?! outstanding)|other financial/.test(s))); put('payables', dues)

  put('operatingCashFlow', last(hits(C, /net cash.*operating activit|operating activities \(a\)|net cash.*\(?used in\)? operating$|cash (?:flows? )?(?:generated )?(?:from|used).*operating activit/, /before|changes/).slice(0, 2)))
  put('capex', hits(C, /(?:purchase|acquisition|payments?|expenditure|additions?).{0,40}(?:property|fixed assets|intangible|capital)/, /proceeds|sale of|subsidiar|business|shares/)); V.capex?.forEach((f) => { if (f) f.v = Math.abs(f.v) })

  const g = (m: Metric, k: number) => V[m]?.[k]?.v ?? null
  const check = (k: number, what: string, a: number | null | undefined, b: number | null | undefined) => { if (a !== null && a !== undefined && b !== null && b !== undefined) out.checks.push({ fy: years[k], what, ok: Math.abs(a - b) <= Math.max(1.01, Math.abs(b) * 1e-5) }) }
  const printed = !!V.totalLiabilities
  years.forEach((_, k) => {
    if (te > 0) check(k, 'The costs add up to total expenses', costs.reduce((a, r) => a + (r.cells[k] ?? 0), 0), P[te].cells[k])
    check(k, 'Total assets equal total equity and liabilities', g('totalAssets', k), B.find((r) => at(r).some((q) => /^total (?:equity|liabilities) (?:and|&) (?:equity|liabilities)/.test(q)))?.cells[k])
    if (printed) check(k, 'Total assets less total liabilities equal total equity', (g('totalAssets', k) ?? NaN) - (g('totalLiabilities', k) ?? NaN), g('equity', k))
    // Costs such as tax can be printed as a deduction. The profit lines show which way round they are.
    const p = g('pbt', k), n = g('netProfit', k), t = V.tax?.[k]; if (p !== null && n !== null && (!t || Math.abs(p - t.v - n) > 1) && !hits(P, /discontinu/).some((x) => x.cells[k])) (V.tax ??= [null, null])[k] = { v: +(p - n).toFixed(2), page: all[pi].page, line: 'Profit before tax less net profit', worked: true }
    const parts = (['revenue', 'otherIncome', 'materials', 'employeeCost', 'financeCosts', 'depreciation', 'otherExpenses'] as Metric[]).map((m) => g(m, k))
    if (p !== null && !parts.includes(null)) { const [r, o, ...costs] = parts as number[], gap = p - (r + o - costs.reduce((a, b) => a + b, 0)), odd = hits(P, /exceptional|share of .*(?:associate|joint)/, /before/).filter((x) => x.cells[k])
      ;(V.exceptional ??= [null, null])[k] = Math.abs(gap) < 0.05 ? { v: 0, page: all[pi].page, line: 'None reported' } : adds(k) || odd.length ? { v: +gap.toFixed(2), page: (odd[0] ?? P[ti]).page, line: odd.map((x) => x.label).join(' + ') || 'Between total expenses and profit before tax', worked: true } : null }
    const a = g('totalAssets', k), e = g('equity', k); if (a !== null && e !== null && g('totalLiabilities', k) === null) (V.totalLiabilities ??= [null, null])[k] = { v: +(a - e).toFixed(2), page: V.totalAssets![k]!.page, line: 'Total assets less total equity', worked: true }
    // Every report lists these when they exist, so a complete balance sheet without the row means none.
    if (a !== null && e !== null && B.some((r) => r.section === 'cl')) for (const m of ['currentInvestments', 'borrowingsLong', 'borrowingsShort', 'leaseLiabilities', 'inventories'] as Metric[]) if (g(m, k) === null && !(m === 'borrowingsLong' && split('ncl')) && !(m === 'borrowingsShort' && split('cl'))) (V[m] ??= [null, null])[k] = { v: 0, page: V.totalAssets![k]!.page, line: 'No such row in the balance sheet', worked: true }
  })
  const head = all[pi].text.slice(0, 1500); out.unit = (['crore', 'million', 'lakh', 'thousand'] as Unit[]).find((u) => new RegExp(`${u === 'million' ? '(?:million|\\bmn\\b)' : u === 'lakh' ? '(?:lakh|lac)s?' : u}`).test(head)) ?? null
  return out
}
