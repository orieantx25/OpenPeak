import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { brief, byId, companies } from '../data.ts'
import { FitDetail, FitTable, fitTitle } from '../fit-view.tsx'
import { fit } from '../lib/fit.ts'
import { deriveAll, diagnose, health } from '../lib/finance.ts'
import { lbo, type Deal } from '../lib/lbo.ts'
import { LEVERS, topLevers } from '../lib/plan.ts'
import { baseOf, defaults, simulate, type Assumptions, type SimBase } from '../lib/simulate.ts'
import { SHARED } from '../site.ts'
import type { Company } from '../lib/types.ts'
import { Chart, cr, fmt, PageHead, Pinned, Section, Slider, Stat } from '../ui.tsx'

export let uploaded: Company | null = null
export const setUploaded = (c: Company | null) => { uploaded = c }
/** The turnaround page opens on the company that needs one most. */
const weakest = [...companies].sort((a, b) => (health(deriveAll(a)).score ?? 999) - (health(deriveAll(b)).score ?? 999))[0]
function usePick(first = companies[0]) {
  const [sp, set] = useSearchParams(), c = byId(sp.get('c') ?? '') ?? uploaded ?? first
  const picker = <label className="flex flex-wrap items-center gap-3 no-print"><span className="font-semibold">Company</span><select className="field text-ink" value={c?.id} onChange={(e) => set(e.target.value === 'yours' ? {} : { c: e.target.value })}>{uploaded && <option value="yours">{uploaded.short} (your file)</option>}{companies.map((x) => <option key={x.id} value={x.id}>{x.short}</option>)}</select></label>
  return { c, picker }
}

export function Turnaround() {
  const { c, picker } = usePick(weakest)
  if (!c) return null
  const b = baseOf(c)
  return <><PageHead colour="neel" art="valley" title={<>What would it take to {(health(deriveAll(c)).score ?? 0) >= 70 ? 'lift' : 'fix'} {brief(c)}?</>} lead="Move a control and watch five years change. The maths is fixed and published. The assumptions are yours."><div className="mt-8">{picker}</div></PageHead><div className="wrap pb-24">
    {b ? <Sim key={c.id} c={c} b={b} /> : <p className="card p-5 mt-6">{c.short} is missing a figure the simulator needs. <Link className="link" to={`/companies/${c.id}`}>See which figures were not found</Link></p>}</div></>
}
function Sim({ c, b }: { c: Company; b: SimBase }) {
  const ds = deriveAll(c), base = defaults(b, ds.at(-1)!.growth), found = diagnose(ds)
  const presets: Record<string, Assumptions> = {
    'No action': base,
    Recovery: { ...base, growth: Math.max(base.growth, 6), price: 3, materialSaving: 3, peopleSaving: 5, overheadSaving: 8, workingCapitalDays: 10, assetSale: Math.round(b.debt * 0.05), newEquity: Math.round(b.debt * 0.1), debtRepayment: Math.round(b.debt * 0.03) },
    Downside: { ...base, growth: Math.min(base.growth - 8, -3), price: -2, costInflation: 7, interestRate: Math.round((base.interestRate + 1.5) * 10) / 10 },
  }
  const [name, setName] = useState('Recovery'), [a, setA] = useState(presets.Recovery)
  const s = simulate(b, a), z = simulate(b, base), end = s[4], idle = z[4], labels = [b.label, ...s.map((x) => x.label)], d = ds.at(-1)!
  const up = (k: keyof Assumptions) => (n: number) => { setName('Custom'); setA({ ...a, [k]: n }) }
  const crore = Math.max(100, Math.round(b.debt), Math.round((b.materials + b.people + b.overheads - b.revenue) * 3)), st = Math.max(1, Math.round(crore / 100))
  const plan = topLevers(found)
  const horizon = ['First 30 to 90 days', 'Three to twelve months', 'One to two years']
  return <><div className="flex flex-wrap gap-2 mt-6 no-print" role="group" aria-label="Scenario">{Object.keys(presets).map((k) => <button key={k} aria-pressed={name === k} onClick={() => { setName(k); setA(presets[k]) }} className={`pick ${name === k ? 'bg-ink text-paper border-ink!' : ''}`}>{k}</button>)}{name === 'Custom' && <span className="min-h-11 px-4 flex items-center text-muted">Custom scenario</span>}</div>
    <div className="grid lg:grid-cols-[20rem_1fr] gap-6 mt-8 items-start">
      <div className="card p-5 grid gap-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
        <h2 className="text-lg">Earn more</h2><Slider label="Volume growth a year" value={a.growth} set={up('growth')} min={-20} max={40} unit="%" /><Slider label="One-time price change" value={a.price} set={up('price')} min={-20} max={40} unit="%" help="Assumes no volume is lost" />
        <h2 className="text-lg">Spend less</h2><Slider label="Material cost saving" value={a.materialSaving} set={up('materialSaving')} min={0} max={20} step={0.5} unit="%" /><Slider label="Employee cost saving" value={a.peopleSaving} set={up('peopleSaving')} min={0} max={40} unit="%" /><Slider label="Other expense saving" value={a.overheadSaving} set={up('overheadSaving')} min={0} max={40} unit="%" help="Savings arrive over two years" /><Slider label="Cost inflation a year" value={a.costInflation} set={up('costInflation')} min={0} max={15} step={0.5} unit="%" />
        <h2 className="text-lg">Fix the balance sheet</h2><Slider label="New equity, year 1" value={a.newEquity} set={up('newEquity')} min={0} max={crore} step={st} unit="₹" /><Slider label="Asset sales, year 1" value={a.assetSale} set={up('assetSale')} min={0} max={crore} step={st} unit="₹" /><Slider label="Debt repaid each year" value={a.debtRepayment} set={up('debtRepayment')} min={0} max={Math.round(crore / 3)} step={st} unit="₹" /><Slider label="Interest rate" value={a.interestRate} set={up('interestRate')} min={0} max={20} step={0.1} unit="%" /><Slider label="Working capital released" value={a.workingCapitalDays} set={up('workingCapitalDays')} min={-30} max={60} unit=" days" /><Slider label="Capital spending" value={a.capexPct} set={up('capexPct')} min={0} max={50} step={0.1} unit="% of revenue" />
      </div>
      <div className="min-w-0"><p className="poster text-4xl sm:text-5xl max-w-[22ch]" role="status">{outcome(c.short, end)}</p>
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-x-5 gap-y-8 mt-8"><Stat label="EBITDA, year 5" value={cr(end.ebitda)} hint={`No action: ${cr(idle.ebitda)}`} /><Stat label="Net profit, year 5" value={cr(end.netProfit)} hint={`No action: ${cr(idle.netProfit)}`} /><Stat label="Debt, year 5" value={cr(end.debt)} hint={`No action: ${cr(idle.debt)}`} /><Stat label="Break-even revenue" value={end.breakEven === null ? 'None' : cr(end.breakEven)} hint={`Projected revenue: ${cr(end.revenue)}`} /></div>
        <div className="grid xl:grid-cols-2 gap-5 mt-10"><Chart title="EBITDA against doing nothing" labels={labels} unit="cr" series={[{ name: name, kind: 'line', data: [d.ebitda, ...s.map((x) => x.ebitda)] }, { name: 'No action', kind: 'line', data: [d.ebitda, ...z.map((x) => x.ebitda)] }]} />
          <Chart title="Debt against doing nothing" labels={labels} unit="cr" series={[{ name: name, kind: 'line', data: [d.debt, ...s.map((x) => x.debt)] }, { name: 'No action', kind: 'line', data: [d.debt, ...z.map((x) => x.debt)] }]} />
          <Chart title="Interest cover" note="Operating profit divided by interest" labels={labels} unit="x" ref0={{ value: 1, label: 'Covers interest: 1×' }} series={[{ name: 'Interest cover', kind: 'line', data: [d.interestCover, ...s.map((x) => x.cover)] }]} />
          <Chart title="Cash left after everything" note="After tax, interest and capital spending" labels={s.map((x) => x.label)} unit="cr" series={[{ name: 'Free cash flow', data: s.map((x) => x.fcf) }]} /></div>
      </div></div>
    <Pinned items={[['Net profit, year 5', cr(end.netProfit)], ['Debt, year 5', cr(end.debt)]]} />
    <Section title="A plan to discuss" lead={found.length ? `Ideas matched to the ${found.length} warning sign${found.length > 1 ? 's' : ''} in ${c.short}’s accounts. They are starting points, not findings: test each one with management.` : undefined}>
      {plan.length ? <div className="grid gap-3">{plan.map((l) => <article key={l} className="border-t-2 border-line pt-6 pb-4"><h3 className="text-3xl">{LEVERS[l].name}</h3><p className="mt-1">{LEVERS[l].idea}</p><p className="text-sm text-muted mt-1">Because: {found.filter((f) => f.levers.includes(l)).map((f) => f.title.toLowerCase()).join('; ')}.</p><ol className="grid md:grid-cols-3 gap-4 mt-4">{LEVERS[l].steps.map((x, i) => <li key={x}><p className="text-sm text-muted">{horizon[i]}</p><p>{x}</p></li>)}</ol><p className="text-sm mt-4"><strong>Main risk:</strong> {LEVERS[l].risk}</p></article>)}</div> : <p className="card p-5">No warning rule was triggered, so there is no turnaround plan to suggest. You can still test scenarios above.</p>}
      {!SHARED && <button className="btn mt-5 no-print" onClick={() => window.print()}>Save as PDF</button>}</Section>
    <details className="mt-10"><summary>How the simulator works</summary><ul className="list-disc pl-5 mt-3 grid gap-2 max-w-[70ch] text-muted"><li>Materials move with volume. Employee and other costs move with inflation and half of volume growth.</li><li>Asset sales and new equity repay debt in year 1. If cash runs out, the shortfall becomes new debt.</li><li>Depreciation stays at its {b.label} level. Tax is 25% of profit, and past losses give no tax relief.</li><li>Lease payments are treated as part of debt and interest. Accounting gains and one-off items are left out.</li></ul></details></>
}
function outcome(n: string, y: { netProfit: number; cover: number | null; fcf: number }) {
  if (y.netProfit > 0 && y.fcf > 0) return `On these assumptions, ${n} is profitable and generating cash by year 5.`
  if (y.netProfit > 0) return `On these assumptions, ${n} is profitable by year 5 but still spends more cash than it makes.`
  if (y.cover !== null && y.cover > 1) return `On these assumptions, ${n} covers its interest by year 5.`
  return `On these assumptions, ${n} is still losing money in year 5.`
}

export function Buyout() {
  const { c, picker } = usePick(byId('crompton')), [, set] = useSearchParams()
  const pick = (id: string) => { set({ c: id }, { preventScrollReset: true }); requestAnimationFrame(() => document.getElementById('test')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })) }
  return c ? <><PageHead colour="sun" art="slabs" title={<>Would buying {brief(c)} pay?</>} lead="A private equity buyer pays partly with debt, improves the business, repays the debt and sells."><div className="mt-8">{picker}</div></PageHead><div className="wrap pb-24"><div id="test" className="scroll-mt-24"><Lbo key={c.id} c={c} /></div>
    <Section id="fit" title={fitTitle(fit(deriveAll(c)))} lead={`Buyout debt has to be repaid from ${brief(c)}’s own profit. Five measures show how well it could cope.`}><FitDetail c={c} /></Section>
    <Section id="fits" title="Which businesses could carry a buyout?" lead="The same five measures for every company here, strongest first. Pick one to test it."><FitTable on={c.id} pick={pick} /></Section></div></> : null
}
function Lbo({ c }: { c: Company }) {
  const d = deriveAll(c).at(-1)!, ok = d.ebitda !== null && d.ebitda > 0 && d.ebitdaMargin !== null
  const y = c.years.at(-1)!, clamp = (v: number, a: number, b: number) => Math.round(Math.min(b, Math.max(a, v)) * 10) / 10
  const [x, setX] = useState<Deal>({ ebitda: ok ? d.ebitda! : 100, margin: ok ? d.ebitdaMargin! : 15, entryMultiple: 10, debtPct: 50, interestRate: 11, growth: clamp(d.growth ?? 8, 0, 12), marginGain: 2, capexPct: clamp(((y.values.capex?.v ?? 0) / (d.revenue ?? 1)) * 100, 1, 12), taxRate: 25, feePct: 2, exitMultiple: 10, years: 5, depreciationPct: clamp(((y.values.depreciation?.v ?? 0) / (d.revenue ?? 1)) * 100, 1, 15) })
  const r = lbo(x), up = (k: keyof Deal) => (n: number) => setX({ ...x, [k]: n })
  const irr = (v: number | null) => v === null ? 'Total loss' : fmt(v, '%'), marks = (m: number) => [-2, -1, 0, 1, 2].map((k) => m + k).filter((v) => v > 0)
  const weak = r.minCover !== null && r.minCover < 1.5
  return <>{!ok && <p className="card border-warn p-4 mt-6">{c.short} had no operating profit to borrow against, so a debt-funded buyout is not realistic. The example below uses ₹100 crore of EBITDA.</p>}
    <div className="grid lg:grid-cols-[20rem_1fr] gap-6 mt-8 items-start"><div className="card p-5 grid gap-4"><h2 className="text-lg">Buy</h2><Slider label="Price paid" value={x.entryMultiple} set={up('entryMultiple')} min={3} max={30} step={0.5} unit="× EBITDA" /><Slider label="Paid with debt" value={x.debtPct} set={up('debtPct')} min={0} max={80} unit="%" /><Slider label="Interest rate" value={x.interestRate} set={up('interestRate')} min={5} max={20} step={0.5} unit="%" />
      <h2 className="text-lg">Improve</h2><Slider label="Revenue growth a year" value={x.growth} set={up('growth')} min={-10} max={30} step={0.5} unit="%" /><Slider label="Margin gain by exit" value={x.marginGain} set={up('marginGain')} min={-10} max={15} step={0.5} unit=" points" /><Slider label="Capital spending" value={x.capexPct} set={up('capexPct')} min={0} max={20} step={0.1} unit="% of revenue" />
      <h2 className="text-lg">Sell</h2><Slider label="Sale price" value={x.exitMultiple} set={up('exitMultiple')} min={3} max={30} step={0.5} unit="× EBITDA" /><Slider label="Years held" value={x.years} set={up('years')} min={3} max={8} unit="" /></div>
      <div className="min-w-0"><div className="grid grid-cols-2 xl:grid-cols-4 gap-x-5 gap-y-8"><Stat label="Yearly return (IRR)" value={irr(r.irr)} /><Stat label="Money multiple" value={fmt(r.moic, '×', 2)} hint={`${cr(r.equity)} becomes ${cr(r.exitEquity)}`} /><Stat label="Price paid" value={cr(r.price)} hint={`Debt ${cr(r.debt)}`} /><Stat label="Lowest interest cover" value={r.minCover === null ? 'No debt' : fmt(r.minCover, '×')} hint="EBITDA against interest" /></div>
        {weak && <p className="card border-bad p-4 mt-4"><strong>Too much debt.</strong> EBITDA covers interest only {fmt(r.minCover, ' times')} in the tightest year. Lenders would probably refuse this structure.</p>}
        <div className="grid xl:grid-cols-2 gap-5 mt-10"><Chart title="Where the gain comes from" labels={['Profit growth', 'Sale multiple', 'Debt repaid', 'Fees']} unit="cr" series={[{ name: 'Value added', data: [r.bridge.profit, r.bridge.multiple, r.bridge.debt, r.bridge.fees] }]} /><Chart title="Debt after each year" labels={['Start', ...r.rows.map((q) => `Year ${q.year}`)]} unit="cr" series={[{ name: 'Debt', data: [r.debt, ...r.rows.map((q) => q.debt)] }]} /></div>
        <h2 className="text-xl mt-8">If the prices are different</h2><p className="text-sm text-muted mt-1">Yearly return by purchase price (down) and sale price (across)</p>
        <div className="card overflow-x-auto mt-3"><table className="w-full text-right"><thead><tr><th className="p-3 text-left font-semibold">Buy \ Sell</th>{marks(x.exitMultiple).map((m) => <th key={m} className="p-3 font-semibold num">{m}×</th>)}</tr></thead><tbody>{marks(x.entryMultiple).map((e) => <tr key={e} className="border-t border-line"><th className="p-3 text-left font-semibold num">{e}×</th>{marks(x.exitMultiple).map((m) => { const v = lbo({ ...x, entryMultiple: e, exitMultiple: m }).irr, here = e === x.entryMultiple && m === x.exitMultiple; return <td key={m} className={`p-3 num whitespace-nowrap ${here ? 'bg-sun text-onsun font-semibold' : ''}`}>{irr(v)}</td> })}</tr>)}</tbody></table></div>
        <p className="text-sm text-muted mt-3 max-w-[70ch]">Starts from {ok ? `${c.short}’s ${d.fy} EBITDA of ${cr(d.ebitda)}` : 'the example EBITDA'}. All spare cash repays debt. Multiples are your assumptions, not valuations, and this is not an offer or a price target.</p></div></div><Pinned items={[['Yearly return', irr(r.irr)], ['Money multiple', fmt(r.moic, '×', 2)]]} /></>
}
