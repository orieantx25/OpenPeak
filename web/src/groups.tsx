import { useState } from 'react'
import { brief, companies, startups } from './data.ts'
import { get } from './lib/finance.ts'
import type { Company } from './lib/types.ts'

/** The industries, in the order they are offered. A new one in the data joins the end. */
const ORDER = ['Apps and marketplaces', 'Payments and finance apps', 'Software and IT', 'Shops, fashion and restaurants', 'Food and everyday goods', 'Vehicles', 'Travel and offices', 'Homes and building', 'Energy and metals', 'Medicines and machines', 'Telecom and transport']
const place = (g: string) => { const i = ORDER.indexOf(g); return i < 0 ? ORDER.length : i }
export const INDUSTRIES = [...new Set(companies.map((c) => c.industry ?? 'Other'))].sort((a, b) => place(a) - place(b))
export const inIndustry = (g: string) => companies.filter((c) => (c.industry ?? 'Other') === g)

const sales = (c: Company) => get(c.years.at(-1), 'revenue') ?? 0, top = (xs: Company[], n: number) => [...xs].sort((a, b) => sales(b) - sales(a)).slice(0, n)
/** The largest of each kind, so that a chart opens on names people know and mixes both kinds. */
export const LARGEST = [...top(startups, 7), ...top(companies.filter((c) => c.kind !== 'startup'), 7)]
export const MIX = 'Largest of each kind'
export const listOf = (g: string) => g === MIX ? LARGEST : inIndustry(g)

/** Buttons that choose which companies a chart shows. It opens on a group that holds `first`, if one is given. */
export function useGroup(first?: string) {
  const [on, set] = useState(() => !first || LARGEST.some((c) => c.id === first) ? MIX : companies.find((c) => c.id === first)?.industry ?? MIX)
  const chips = <div className="chips flex gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible -mx-5 px-5 sm:mx-0 sm:px-0 pb-1" role="group" aria-label="Which companies to show">{[MIX, ...INDUSTRIES].map((g) => <button key={g} className={`pick shrink-0 ${on === g ? 'bg-sun text-onsun border-sun!' : ''}`} aria-pressed={on === g} onClick={() => set(g)}>{g}</button>)}</div>
  return { on, list: listOf(on), chips }
}
/** Every company, grouped by industry, for a drop-down list. */
export const Options = () => <>{INDUSTRIES.map((g) => <optgroup key={g} label={g}>{inIndustry(g).map((c) => <option key={c.id} value={c.id}>{brief(c)}</option>)}</optgroup>)}</>
/** Shows the start of a long list, with a button for the rest. */
export function useMore<T>(all: T[], first: number) {
  const [open, set] = useState(false), rest = all.length - first
  return { shown: open ? all : all.slice(0, first), more: rest > 0 ? <button className="btn mt-6 no-print" aria-expanded={open} onClick={() => set(!open)}>{open ? 'Show fewer' : `Show all ${all.length}`}</button> : null }
}
