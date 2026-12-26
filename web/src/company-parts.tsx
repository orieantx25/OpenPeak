import { useState } from 'react'
import { LARGEST } from './groups.tsx'
import { brief, companies } from './data.ts'
import { deriveAll, get, health, verdict } from './lib/finance.ts'
import { room } from './lib/outlook.ts'
import { hundred } from './lib/story.ts'
import type { Company, Metric } from './lib/types.ts'
import { ROWS } from './lib/upload.ts'
import { Chevron, Sheet, Tabs } from './phone/kit.tsx'
import { usePhone } from './phone/use-phone.ts'
import { cr } from './ui.tsx'

/* What the company pages share between the computer and phone layouts. */
export const summary = (c: Company) => { const ds = deriveAll(c); return { c, ds, d: ds.at(-1)!, h: health(ds), v: verdict(ds) } }
const list = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`

/** The first few names, and how many more there are. */
const named = (xs: string[]) => xs.length <= 5 ? list(xs) : `${xs.slice(0, 4).join(', ')} and ${xs.length - 4} more`

/** Findings for the front page, worked out from the accounts so they stay true after a sync. */
export function takeaways() {
  const all = companies.map(summary), cannot = all.filter((x) => { const r = room(x.c); return r && r.kind !== 'room' })
  const climb = all.map((x) => ({ x, r: (x.d.revenue ?? 0) / (x.ds[0].revenue || Infinity) })).sort((a, b) => b.r - a.r)[0]
  const owed = all.map((x) => ({ x, i: hundred(x.c.years.at(-1)!)?.parts[4] ?? 0 })).sort((a, b) => b.i - a.i)[0]
  return [
    { n: `₹${owed.i}`, t: `of every ₹100 ${brief(owed.x.c)} earns from customers goes on interest.`, id: owed.x.c.id },
    { n: `${climb.r.toFixed(1)}×`, t: `is how much ${brief(climb.x.c)}’s sales have multiplied since ${climb.x.ds[0].fy}, the steepest climb here.`, id: climb.x.c.id },
    { n: `${Math.round((cannot.length / all.length) * 100)}%`, t: `of these ${all.length} companies do not earn enough from operations to pay their interest: ${named(cannot.sort((a, b) => (b.d.revenue ?? 0) - (a.d.revenue ?? 0)).map((x) => brief(x.c)))}.`, id: null },
  ]
}

/** A few well-known names from both ends, one tap away. */
export const QUICK = [0, 7, 1, 8, 2, 9].flatMap((i) => LARGEST[i] ?? [])

export const Spark = ({ c }: { c: Company }) => { const v = c.years.map((y) => get(y, 'revenue') ?? 0), m = Math.max(...v); return <svg width="92" height="46" viewBox="0 0 92 46" aria-hidden="true">{v.map((q, i) => <rect key={i} x={i * 24} y={46 - (q / m) * 44} width="20" height={(q / m) * 44} rx="3" fill={i === v.length - 1 ? (c.kind === 'startup' ? 'var(--s3)' : 'var(--s1)') : 'var(--line)'} />)}</svg> }

/** Names the cost that moved most between the first and last year. */
export function mixTitle(c: Company) {
  const h = c.years.map(hundred), a = h[0], b = h.at(-1); if (!a || !b) return 'Where each year’s ₹100 went'
  const names = ['goods and materials', 'people', 'other running costs', 'wear of equipment', 'interest'], m = b.parts.map((x, i) => ({ i, by: x - a.parts[i] })).sort((p, q) => Math.abs(q.by) - Math.abs(p.by))[0]
  return Math.abs(m.by) < 2 ? 'The mix of costs has barely changed' : `Spending on ${names[m.i]} went from ₹${a.parts[m.i]} to ₹${b.parts[m.i]} of every ₹100`
}
export const cashTitle = (cash: number, profit: number) => profit < 0 && cash < 0 ? `It used ${cash >= profit ? 'less' : 'more'} cash than the operating loss suggests` : `${cash >= profit ? 'More' : 'Less'} cash came in than operating profit suggests`
export const climbTitle = (s: { fy: string; score: number | null }[]) => { const v = s.filter((x) => x.score !== null), a = v[0]?.score ?? 0, b = v.at(-1)?.score ?? 0; return b > a + 2 ? `Health climbed from ${a} to ${b}` : b < a - 2 ? `Health slipped from ${a} to ${b}` : `Health has held near ${b}` }
export function Statement({ c }: { c: Company }) {
  const [open, setOpen] = useState<{ m: Metric; l: string; fy: string } | null>(null)
  const y = c.years.find((x) => x.fy === open?.fy), f = open ? y?.values[open.m] : null, s = c.sources.find((x) => x.id === f?.src)
  const groups: [string, number, number][] = [['Profit and loss', 0, 11], ['Balance sheet', 11, 26], ['Cash flow', 26, 28]]
  const phone = usePhone(), [fy, setFy] = useState(c.years.at(-1)!.fy), whole = (v: number | null) => v === null ? <span className="text-muted font-normal">Not found</span> : v.toLocaleString('en-IN', { maximumFractionDigits: 0 }).replace('-', '−')
  const from = f && (s?.url ? <a className="link" href={`${s.url}${f.page ? `#page=${f.page}` : ''}`} target="_blank" rel="noreferrer">{s.title}{f.page ? `, PDF page ${f.page}` : ''}</a> : s?.title)
  // A phone shows one year at a time. Tapping a figure opens all its years and the page it came from.
  if (phone) return <><Tabs label="Year" items={c.years.map((x) => [x.fy, x.fy] as const)} on={fy} set={setFy} />{groups.map(([g, a, b]) => <div key={g} className="mt-7"><h3 className="text-2xl mb-1">{g}</h3>{ROWS.slice(a, b).filter(([m]) => c.years.some((x) => x.values[m])).map(([m, l]) => <button key={m} type="button" className="choice" aria-haspopup="dialog" onClick={() => setOpen({ m, l, fy })}><span className="grow">{l}</span><span className="num font-semibold whitespace-nowrap">{whole(get(c.years.find((x) => x.fy === fy)!, m))}</span><Chevron size={15} /></button>)}</div>)}
    <Sheet open={!!open} close={() => setOpen(null)} title={open?.l ?? 'Figure'}>{open && <><ul>{c.years.map((x) => <li key={x.fy} className={`flex justify-between py-3 border-b border-line ${x.fy === open.fy ? 'font-semibold' : ''}`}><span>{x.fy}</span><span className="num">{x.values[open.m] ? cr(get(x, open.m), 2) : 'Not found'}</span></li>)}</ul><p className="mt-5">{f ? <>{open.fy} was read from {from}{f.note ? `. ${f.note}` : '.'}</> : `The ${open.fy} figure was not found in the source.`}</p></>}</Sheet></>
  return <><div className="card overflow-x-auto"><table className="w-full text-sm"><caption className="sr-only">Reported figures by year</caption><thead><tr><th className="text-left p-3 sticky left-0 bg-card">₹ crore</th>{c.years.map((x) => <th key={x.fy} className="text-right p-3 font-semibold">{x.fy}</th>)}</tr></thead>
    {groups.map(([g, a, b]) => <tbody key={g}><tr><th colSpan={c.years.length + 1} className="text-left p-3 pt-5 poster text-xl">{g}</th></tr>{ROWS.slice(a, b).filter(([m]) => c.years.some((x) => x.values[m])).map(([m, l]) => <tr key={m} className="border-t border-line"><td className="p-3 py-1 sticky left-0 bg-card min-w-36">{l}</td>{c.years.map((x) => { const v = get(x, m); return <td key={x.fy} className="text-right"><button className="num px-3 min-h-9 w-full text-right whitespace-nowrap hover:bg-paper" aria-label={`${l}, ${x.fy}: ${v ?? 'not found'}. Show source`} onClick={() => setOpen({ m, l, fy: x.fy })}>{v === null ? <span className="text-muted">Not found</span> : v.toLocaleString('en-IN', { maximumFractionDigits: 0 }).replace('-', '−')}</button></td> })}</tr>)}</tbody>)}</table></div>
    <p className="mt-3 min-h-12 text-sm" role="status">{open && f ? <><strong>{open.l}, {open.fy}: {cr(f.v, 2)}.</strong> {s?.url ? <a className="link" href={`${s.url}${f.page ? `#page=${f.page}` : ''}`} target="_blank" rel="noreferrer">{s.title}{f.page ? `, PDF page ${f.page}` : ''}</a> : s?.title}{f.note ? `. ${f.note}` : ''}</> : open ? 'This figure was not found in the source.' : 'Select any figure to open its source.'}</p></>
}
