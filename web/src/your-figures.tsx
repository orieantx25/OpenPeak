import { useState, type ChangeEvent, type ReactNode } from 'react'
import type { Company } from './lib/types.ts'
import { parseCsv, template, toCompany } from './lib/upload.ts'
import { ReadReport } from './pages/read-report.tsx'
import { setUploaded, uploaded } from './sim-parts.ts'
import { SHARED } from './site.ts'
import { PageHead } from './ui.tsx'

function CopyTemplate() {
  const [said, say] = useState('')
  return <><button className="btn" onClick={() => navigator.clipboard.writeText(template()).then(() => say('Copied. Paste it into a blank text file and save it as company.csv.'), () => say('Copying was blocked. Open the site itself to download the template.'))}>Copy the template</button><p role="status" className="text-sm mt-2">{said}</p></>
}

/** Reads a company's figures from a report or a sheet, then shows the page for it. */
export function YourFigures({ show }: { show: (c: Company) => ReactNode }) {
  const [c, setC] = useState<Company | null>(uploaded), [err, setErr] = useState<string[]>([])
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return
    try {
      if (f.size > 5e6) throw new Error('That file is over 5 MB. Use the template, which is much smaller.')
      const rows: unknown[][] = /\.xlsx$/i.test(f.name) ? await (await import('read-excel-file/browser')).readSheet(f) : /\.csv$/i.test(f.name) ? parseCsv(await f.text()) : (() => { throw new Error('Choose an .xlsx or .csv file.') })()
      const r = toCompany(rows, f.name); setErr(r.errors); setC(r.company ?? null); setUploaded(r.company ?? null)
    } catch (x) { setErr([x instanceof Error ? x.message : 'The file could not be read.']); setC(null); setUploaded(null) }
  }
  return <><PageHead colour="neel" art="dawn" title="Analyse your own company" lead="Your file is read inside this browser tab. It is never uploaded, and it is gone when you close the tab." /><div className="wrap pb-16">
    <ReadReport done={(x) => { setErr([]); setC(x); setUploaded(x) }} />
    <h2 className="text-3xl mt-12">Or type the figures in</h2><p className="text-muted mt-1">Best for accounts that are not in an annual report, or are scanned pictures.</p>
    <ol className="grid md:grid-cols-2 gap-5 mt-5"><li className="card p-7 min-w-0"><h3 className="text-2xl">1. Fill in the template</h3><p className="text-muted mt-1 mb-4">Use ₹ crore. Leave a cell blank if you do not have the figure.</p>{SHARED ? <CopyTemplate /> : <a className="btn" download="company-template.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent('\ufeff' + template())}`}>Download the template</a>}</li><li className="card p-7 min-w-0"><h3 className="text-2xl"><label htmlFor="file">2. Choose the finished file</label></h3><p className="text-muted mt-1 mb-4">Excel (.xlsx) or CSV.</p><input id="file" type="file" accept=".csv,.xlsx" onChange={pick} className="picker" /></li></ol>
    {err.length > 0 && <div role="alert" className="card border-l-4 border-bad p-4 mt-4"><p className="font-semibold">{c ? 'Some rows need a look' : 'The file could not be used'}</p><ul className="list-disc pl-5 mt-1">{err.slice(0, 8).map((x) => <li key={x}>{x}</li>)}</ul></div>}</div>
    {c && <div id="your-result">{show(c)}</div>}</>
}
