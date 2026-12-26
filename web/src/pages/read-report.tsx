import { useMemo, useState, type ChangeEvent } from 'react'
import { type Draft, PER_CRORE, type Unit } from '../lib/pdf.ts'
import { readPdf } from '../lib/pdf-file.ts'
import type { Company, Metric } from '../lib/types.ts'
import { num, ROWS, toCompany } from '../lib/upload.ts'
import { Tabs } from '../phone/kit.tsx'
import { usePhone } from '../phone/use-phone.ts'

interface Read { name: string; draft: Draft }
interface Cell { text: string; page: number; line: string; worked: boolean; file: string }
const LIMIT = 80e6, show = (v: number) => String(+v.toFixed(2))

/** Years from every report in crore, oldest first. The newer report wins where two cover the same year. */
function merge(reads: Read[], units: Partial<Record<string, Unit>>) {
  const cells: Partial<Record<Metric, Record<string, Cell>>> = {}, years = new Set<string>()
  for (const { name, draft } of [...reads].sort((a, b) => Math.max(...a.draft.years.map((y) => +y.slice(2))) - Math.max(...b.draft.years.map((y) => +y.slice(2))))) draft.years.forEach((fy, k) => {
    years.add(fy)
    for (const [m, xs] of Object.entries(draft.values) as [Metric, Draft['values']['revenue']][]) { const f = xs?.[k]; if (f) (cells[m] ??= {})[fy] = { text: show(f.v / PER_CRORE[units[name] ?? 'crore']), page: f.page, line: f.line, worked: !!f.worked, file: name } }
  })
  return { cells, years: [...years].sort() }
}

export function ReadReport({ done }: { done: (c: Company | null) => void }) {
  const [reads, setReads] = useState<Read[]>([]), [busy, setBusy] = useState(''), [err, setErr] = useState<string[]>([])
  const [units, setUnits] = useState<Partial<Record<string, Unit>>>({}), [edits, setEdits] = useState<Record<string, string>>({}), [name, setName] = useState('')
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])].slice(0, 3); if (!files.length) return
    const got: Read[] = [], bad: string[] = []; setReads([]); setErr([]); setEdits({}); done(null)
    for (const f of files) try {
      if (!/\.pdf$/i.test(f.name)) throw new Error(`${f.name} is not a PDF.`)
      if (f.size > LIMIT) throw new Error(`${f.name} is over 80 MB, which is too large for a browser tab. Save only the pages with the accounts as a new PDF.`)
      setBusy(`Opening ${f.name}`); got.push({ name: f.name, draft: await readPdf(f, (n, of) => { if (n % 5 === 0 || n === of) setBusy(`Reading ${f.name}, page ${n} of ${of}`) }) })
    } catch (x) { bad.push(x instanceof Error ? x.message : `${f.name} could not be read.`) }
    setBusy(''); setErr(bad); setReads(got); setUnits(Object.fromEntries(got.map((r) => [r.name, r.draft.unit ?? undefined]))); setName(files[0].name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').replace(/\b(?:integrated|annual|report|consolidated|fy ?\d+|20\d\d(?: \d\d)?)\b/gi, '').replace(/\s+/g, ' ').trim())
  }
  const { cells, years } = useMemo(() => merge(reads, units), [reads, units]), rows = ROWS.filter(([m]) => m !== 'retainedEarnings' && m !== 'otherDebt')
  // A phone checks one year at a time, so nothing has to scroll sideways.
  const phone = usePhone(), [year, setYear] = useState(''), cols = phone ? [years.includes(year) ? year : years.at(-1)!] : years
  const value = (m: Metric, fy: string) => edits[`${m} ${fy}`] ?? cells[m]?.[fy]?.text ?? ''
  const failed = reads.flatMap((r) => r.draft.checks.filter((c) => !c.ok).map((c) => `${c.fy}: ${c.what.toLowerCase()} did not come out right.`)), passed = reads.reduce((a, r) => a + r.draft.checks.filter((c) => c.ok).length, 0)
  const doubt = reads.filter((r) => r.draft.years.some((fy) => r.draft.checks.filter((c) => c.fy === fy).length < 2))
  const blank = rows.reduce((a, [m]) => a + years.filter((fy) => !value(m, fy).trim()).length, 0), noUnit = reads.some((r) => !units[r.name]), bad = rows.flatMap(([m, l]) => years.filter((fy) => num(value(m, fy)) === undefined).map((fy) => `${l}, ${fy}`))
  const go = () => {
    const { company } = toCompany([['', ...years], ...rows.map(([m, l]) => [l, ...years.map((fy) => value(m, fy))])], name.trim() || 'Your company'); if (!company) return
    company.sources = [...reads.map((r, i) => ({ id: `file${i}`, title: r.name, publisher: 'You', url: '', retrieved: '' })), { id: 'you', title: 'Typed by you', publisher: 'You', url: '', retrieved: '' }]
    for (const y of company.years) for (const [m, f] of Object.entries(y.values)) { if (!f) continue; const c = cells[m as Metric]?.[y.fy], own = edits[`${m} ${y.fy}`] !== undefined; f.src = own || !c ? 'you' : `file${reads.findIndex((r) => r.name === c.file)}`; if (!own && c) f.page = c.page }
    done(company); requestAnimationFrame(() => document.getElementById('your-result')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }))
  }
  return <section className="card p-7 mt-10 min-w-0" aria-labelledby="read-report">
    <h2 id="read-report" className="text-3xl"><label htmlFor="pdf">Start from annual report PDFs</label></h2>
    <p className="text-muted mt-1 mb-4 max-w-[62ch]">Choose the latest annual report. Add the one from two years earlier as well and you get four years, which the outlook needs. The accounts are found and read for you, and you check them before anything is worked out.</p>
    <input id="pdf" type="file" accept=".pdf,application/pdf" multiple onChange={pick} disabled={!!busy} className="picker" />
    <p role="status" className="font-semibold min-h-6 mt-2 break-words">{busy}</p>
    {err.length > 0 && <div role="alert" className="border-l-4 border-bad pl-4 mt-2"><ul>{err.map((x) => <li key={x} className="break-words">{x}</li>)}</ul></div>}
    {reads.length > 0 && <div className="mt-4">
      <h3 className="text-2xl">Check what was read</h3>
      <p className="mt-1 max-w-[68ch]">{passed > 0 && <>{passed} of {passed + failed.length} totals printed in the report agree with these figures. </>}{blank > 0 && <>{blank} {blank === 1 ? 'box is' : 'boxes are'} blank because no clear figure was found. </>}Compare the main ones with the page shown, and correct any that are wrong.</p>
      {doubt.length > 0 && <p role="alert" className="border-l-4 border-bad pl-4 mt-3 max-w-[68ch]"><strong>Check every figure from {doubt.map((r) => r.name).join(' and ')}.</strong> Too few of its printed totals could be found to test the reading, which often means the pages are scans.</p>}
      {failed.length > 0 && <div role="alert" className="border-l-4 border-bad pl-4 mt-3"><p className="font-semibold">Some totals do not agree, so check every figure for that year</p><ul className="list-disc pl-5">{failed.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      {reads.some((r) => !r.draft.group) && <p className="mt-3 max-w-[68ch]">These look like the accounts of the single company. If it has subsidiaries, the consolidated accounts give the full picture.</p>}
      <div className="grid sm:grid-cols-2 gap-4 mt-5"><label className="block min-w-0"><span className="font-semibold">Company name</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="field mt-1 w-full" /></label>
        {reads.map((r) => <label key={r.name} className="block min-w-0"><span className="font-semibold break-words">{r.name} is printed in</span><select value={units[r.name] ?? ''} onChange={(e) => setUnits({ ...units, [r.name]: e.target.value as Unit })} className="field mt-1 w-full"><option value="" disabled>Choose the unit</option>{(['crore', 'million', 'lakh', 'thousand'] as Unit[]).map((u) => <option key={u} value={u}>₹ {u}</option>)}</select></label>)}</div>
      {phone && <Tabs label="Year" className="mt-6" items={years.map((fy) => [fy, fy] as const)} on={cols[0]} set={setYear} />}
      <div className="overflow-x-auto mt-5" tabIndex={0} role="group" aria-label="Figures read from the report, scrolls sideways"><table className="w-full"><caption className="text-left text-sm text-muted pb-2">All figures below are in ₹ crore, whatever the report uses.</caption>
        <thead><tr><th scope="col" className="text-left">Item</th>{cols.map((fy) => <th key={fy} scope="col" className="text-right">{fy}</th>)}</tr></thead>
        <tbody>{rows.map(([m, l]) => <tr key={m} className="border-t border-line"><th scope="row" className="text-left font-normal py-2 pr-2 min-w-24 sm:min-w-36">{l}</th>{cols.map((fy) => { const c = cells[m]?.[fy], own = edits[`${m} ${fy}`] !== undefined; return <td key={fy} className="py-2 pl-2 text-right align-top"><input aria-label={`${l}, ${fy}, ₹ crore`} aria-invalid={num(value(m, fy)) === undefined} inputMode="decimal" value={value(m, fy)} onChange={(e) => setEdits({ ...edits, [`${m} ${fy}`]: e.target.value })} className="field w-22 sm:w-28 px-2 sm:px-3.5 text-right tabular-nums" /><span className="block text-xs text-muted mt-1" title={c?.line}>{own ? 'Your figure' : c ? c.worked ? 'Worked out' : `Page ${c.page}` : 'Not found'}</span></td> })}</tr>)}</tbody></table></div>
      {(noUnit || bad.length > 0) && <p role="alert" className="mt-4 font-semibold">{noUnit ? 'Choose the unit the report is printed in first.' : `Not a number: ${bad.slice(0, 3).join('; ')}.`}</p>}
      <button className="btn mt-5" onClick={go} disabled={noUnit || bad.length > 0 || !years.some((fy) => num(value('revenue', fy)))}>These are right, analyse them</button>
    </div>}
  </section>
}
