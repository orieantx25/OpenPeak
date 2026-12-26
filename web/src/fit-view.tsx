import { brief, companies } from './data.ts'
import { useMore } from './groups.tsx'
import { deriveAll } from './lib/finance.ts'
import { COVER, fit, RATE, type Fit } from './lib/fit.ts'
import type { Company } from './lib/types.ts'
import { cr, fmt } from './ui.tsx'

const ranked = companies.map((c) => ({ c, f: fit(deriveAll(c)) })).sort((a, b) => (b.f.score ?? -1) - (a.f.score ?? -1))
const Cell = ({ points }: { points: number | null }) => <span className="block h-4 rounded-[4px] bg-line overflow-hidden"><span className="block h-full rounded-[4px]" style={{ width: `${(points ?? 0) * 5}%`, background: 'var(--s1)' }} /></span>

/** Every company against the five measures. Pick a row to test that buyout. */
export function FitTable({ on, pick }: { on?: string; pick: (id: string) => void }) {
  const heads = ranked[0].f.measures, { shown, more } = useMore(ranked, 15), mine = ranked.find((r) => r.c.id === on), rows = mine && !shown.includes(mine) ? [...shown, mine] : shown
  return <><div className="hidden md:grid grid-cols-[4rem_minmax(9rem,1.2fr)_repeat(5,minmax(0,1fr))] gap-x-4 px-3 text-sm text-muted" aria-hidden="true"><span>Score</span><span>Company</span>{heads.map((m) => <span key={m.key}>{m.label}</span>)}</div>
    <ol className="mt-2">{rows.map(({ c, f }) => <li key={c.id} className="border-t border-line"><button onClick={() => pick(c.id)} aria-pressed={on === c.id} className={`w-full text-left rounded-xl px-3 py-3 grid grid-cols-[4rem_1fr] md:grid-cols-[4rem_minmax(9rem,1.2fr)_repeat(5,minmax(0,1fr))] gap-x-4 gap-y-2 items-center hover:bg-card ${on === c.id ? 'bg-card outline-2 outline-ink -outline-offset-2' : ''}`}>
      <span className="poster text-4xl">{f.score ?? '–'}</span><span className="min-w-0"><span className="block font-semibold text-lg leading-tight">{brief(c)}</span><span className="text-sm text-muted">{f.band}</span></span>
      <span className="col-start-2 md:col-auto md:contents grid grid-cols-5 gap-2">{f.measures.map((m) => <span key={m.key} className="min-w-0"><Cell points={m.points} /><span className="text-xs text-muted md:sr-only">{m.key === 'margin' ? 'Profit' : m.short}</span><span className="sr-only">: {m.points === null ? 'not found' : `${m.points} of 20`}</span></span>)}</span></button></li>)}</ol>{more}
    <p className="text-sm text-muted mt-4 max-w-[68ch]">Each bar is one measure. A full bar earns all 20 points. Read from the accounts alone: it says nothing about whether a company is for sale, what it is worth, or whether to buy its shares.</p></>
}

const lead = (f: Fit) => f.room && f.room.could <= 0 ? 'Operating profit after depreciation is below zero, so it could not safely carry any loan today.'
  : f.room && f.room.has <= 0 ? `At ${RATE}% interest, its profit could cover the bill twice on about ${cr(f.room.could)} of loans. After counting its cash, it owes nothing today.`
  : f.room ? `At ${RATE}% interest, its profit could cover the bill twice on about ${cr(f.room.could)} of loans. It already owes ${cr(f.room.has)}, after counting its cash.` : null
/** One company's score with the reason for every point. */
export function FitDetail({ c, f = fit(deriveAll(c)) }: { c: Company; f?: Fit }) {
  return <div className="grid lg:grid-cols-[18rem_1fr] gap-x-12 gap-y-8 items-start">
    <div><p className="poster text-[8rem] leading-[.8]">{f.score ?? '–'}</p><p className="text-xl font-semibold mt-5">{f.score === null ? f.band : `${f.band}, out of 100`}</p>{f.cap && <p className="mt-2 text-sm">{f.cap}</p>}{lead(f) && <p className="mt-4">{lead(f)}</p>}</div>
    <dl className="min-w-0">{f.measures.map((m) => <div key={m.key} className="border-t-2 border-line py-4 grid sm:grid-cols-[11rem_1fr] gap-x-8 gap-y-2"><dt><span className="font-semibold text-lg">{m.label}</span><span className="block text-sm text-muted num">{m.points === null ? 'Not found' : `${m.points} of 20 points`}</span></dt><dd className="min-w-0"><Cell points={m.points} /><p className="mt-2 text-sm text-muted">{m.value === null ? 'Not enough years to tell' : m.key === 'steady' && m.points === 0 ? 'Swings too far, or a year without operating profit' : `${fmt(m.value)}${m.unit.startsWith('%') ? '' : ' '}${m.unit}`}. {m.why}. No points at {fmt(m.low, '', 0)}, full points at {fmt(m.high, '', 0)}.</p></dd></div>)}</dl></div>
}
export const fitTitle = (f: Fit) => f.score === null ? 'Not enough figures to judge a buyout' : f.score >= 70 ? 'Its accounts could carry a buyout' : f.score >= 45 ? 'A buyout is possible, with care' : f.score >= 25 ? 'A buyout would be hard to carry' : 'It cannot carry buyout debt today'
export const COVER_WORD = COVER === 2 ? 'twice' : `${COVER} times`
